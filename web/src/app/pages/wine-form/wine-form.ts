import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, merge } from 'rxjs';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { ConfirmService } from '../../core/confirm.service';
import { errorMessage } from '../../core/errors';
import { BOTTLE_FORM_OPTIONS, WINE_TYPES } from '../../core/labels';
import { BottleForm, Country, GrapeEntry, GrapeVariety, ResolvedOrigin, SaveWineRequest, WineFormInitial, WineType } from '../../core/models';
import { findCountry, findRegion, regionRows } from '../../core/origins';
import { ToastService } from '../../core/toast.service';
import { GrapePicker } from '../../shared/grape-picker';
import { SourceMark } from '../../shared/source-mark';
import { DrinkingCurveChart } from '../../shared/drinking-curve-chart';
import { Curve } from '../../core/drinking-curve.logic';
import { FieldMarks } from '../../core/capture';
import { sumPercent, toRequests, unknownNames } from '../../shared/grape-picker.logic';

const blankToNull = (value: string | null): string | null => value?.trim() || null;

@Component({
  selector: 'app-wine-form',
  imports: [ReactiveFormsModule, GrapePicker, SourceMark, DrinkingCurveChart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './wine-form.html',
})
export class WineForm implements OnInit {
  readonly initial = input<WineFormInitial>({});
  readonly submitLabel = input('Speichern');
  readonly minQuantity = input(1);
  readonly busy = input(false);
  /** Photo capture: which values came from the label and which from the web. */
  readonly marks = input<FieldMarks>({});
  readonly saved = output<SaveWineRequest>();
  readonly cancelled = output<void>();

  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  protected readonly types = WINE_TYPES;
  protected readonly bottleForms = BOTTLE_FORM_OPTIONS;
  protected readonly form = inject(NonNullableFormBuilder).group({
    barcode: '',
    name: ['', Validators.required],
    producer: '',
    vintage: new FormControl<number | null>(null, [Validators.min(1500), Validators.max(2200)]),
    type: 'Red' as WineType,
    country: '',
    region: '',
    bottleSizeMl: [750, [Validators.required, Validators.min(1)]],
    bottleForm: new FormControl<BottleForm | null>(null),
    quantity: [1, [Validators.required, Validators.min(1)]],
    drinkFrom: new FormControl<number | null>(null),
    drinkUntil: new FormControl<number | null>(null),
    drinkPeak: new FormControl<number | null>(null, [Validators.min(1800), Validators.max(2300)]),
    drinkSpread: new FormControl<number | null>(null, [Validators.min(0.1), Validators.max(50)]),
    purchasePrice: new FormControl<number | null>(null, Validators.min(0)),
    notes: '',
  });

  /** The user's countries with their regions (origin master data). */
  protected readonly countries = signal<Country[]>([]);

  /** The user's grape varieties and the wine's grapes (by name, in order). */
  protected readonly varieties = signal<GrapeVariety[]>([]);
  protected readonly grapes = signal<GrapeEntry[]>([]);
  protected readonly saving = signal(false);

  private readonly peakValue = toSignal(this.form.controls.drinkPeak.valueChanges, { initialValue: null as number | null });
  private readonly spreadValue = toSignal(this.form.controls.drinkSpread.valueChanges, { initialValue: null as number | null });
  protected readonly year = new Date().getFullYear();

  /** Preview of the entered curve (only when both values are valid). */
  protected readonly previewCurve = computed<Curve | null>(() => {
    const peak = this.peakValue() ?? this.form.controls.drinkPeak.value;
    const spread = this.spreadValue() ?? this.form.controls.drinkSpread.value;
    return peak != null && spread != null && spread > 0 && peak >= 1800
      ? { peak, spread, derived: false }
      : null;
  });

  private readonly countryText =toSignal(this.form.controls.country.valueChanges, { initialValue: '' });
  private readonly regionText = toSignal(this.form.controls.region.valueChanges, { initialValue: '' });

  protected readonly selectedCountry = computed(() => findCountry(this.countries(), this.countryText()));
  protected readonly selectedRegion = computed(() => findRegion(this.selectedCountry(), this.regionText()));
  /** Regions of the chosen country in tree order (children below their parent, with the full path as label). */
  protected readonly regionOptions = computed(() => regionRows(this.selectedCountry()));

  /** What saving would do with the typed names (reuse, suggest or create); refreshed while typing. */
  protected readonly resolved = signal<ResolvedOrigin | null>(null);
  private resolveRun = 0;

  /** Hint under the country field: recognized as an existing one or announced as new. */
  protected readonly countryHint = computed(() => {
    const r = this.resolved();
    if (!r || this.selectedCountry()) return null;
    if (r.country) return { kind: 'match' as const, name: r.country.name };
    if (r.newCountry) return { kind: 'new' as const, name: r.newCountry };
    return null;
  });
  protected readonly regionHint = computed(() => {
    const r = this.resolved();
    if (!r || this.selectedRegion()) return null;
    if (r.region) return { kind: 'match' as const, name: r.region.name, parent: null };
    if (r.newRegion) return { kind: 'new' as const, name: r.newRegion, parent: r.newRegionParent };
    return null;
  });

  /** Set on submit when the form is not valid for reasons other than the field validators. */
  protected readonly originError = signal<string | null>(null);

  private lastCountryId: string | null = null;

  constructor() {
    merge(this.form.controls.country.valueChanges, this.form.controls.region.valueChanges)
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe(() => void this.refreshResolved());
  }

  ngOnInit(): void {
    const { barcode, producer, region, country, grapes, notes, ...rest } =
      this.initial();
    this.grapes.set(grapes ?? []);
    this.form.patchValue({
      ...rest,
      barcode: barcode ?? '',
      producer: producer ?? '',
      country: country ?? '',
      region: region ?? '',
      notes: notes ?? '',
    });
    this.form.controls.quantity.setValidators([
      Validators.required,
      Validators.min(this.minQuantity()),
    ]);
    this.form.controls.quantity.updateValueAndValidity();
    void this.loadOrigins();
    void this.loadGrapes();
    void this.refreshResolved();
  }

  /** A region only belongs to one country: switching to another country clears it. */
  protected onCountryInput(): void {
    this.originError.set(null);
    const id = this.selectedCountry()?.id ?? null;
    if (id !== this.lastCountryId && this.lastCountryId !== null) {
      this.form.controls.region.setValue('');
    }
    this.lastCountryId = id;
  }

  /** Takes the suggested country and remembers the typed name as its alias, so it matches next time. */
  protected async acceptCountrySuggestion(): Promise<void> {
    const suggestion = this.resolved()?.countrySuggestion;
    const typed = this.countryText().trim();
    if (!suggestion) return;
    await this.acceptSuggestion(suggestion.name, typed, this.form.controls.country, (alias) =>
      this.api.addCountryAlias(suggestion.id, alias));
  }

  protected async acceptRegionSuggestion(): Promise<void> {
    const suggestion = this.resolved()?.regionSuggestion;
    const typed = this.resolved()?.newRegion ?? this.regionText().trim();
    if (!suggestion) return;
    await this.acceptSuggestion(suggestion.name, typed, this.form.controls.region, (alias) =>
      this.api.addRegionAlias(suggestion.id, alias));
  }

  private async acceptSuggestion(
    name: string,
    typed: string,
    control: { setValue(value: string): void },
    addAlias: (alias: string) => Promise<unknown>,
  ): Promise<void> {
    control.setValue(name);
    try {
      if (typed && typed.toLowerCase() !== name.toLowerCase()) await addAlias(typed);
      await this.loadOrigins();
    } catch (error) {
      this.toast.error(errorMessage(error));
    }
    await this.refreshResolved();
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  protected async loadGrapes(): Promise<void> {
    try {
      this.varieties.set(await this.api.listGrapes());
    } catch (error) {
      this.toast.error(errorMessage(error));
    }
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const curve = this.form.getRawValue();
    if ((curve.drinkPeak === null) !== (curve.drinkSpread === null)) {
      this.originError.set('Trinkzeitpunkt und Streuung müssen gemeinsam angegeben werden.');
      return;
    }
    if (this.regionText().trim() && !this.countryText().trim()) {
      this.originError.set('Eine Region kann nur zusammen mit einem Land angegeben werden.');
      return;
    }
    if (sumPercent(this.grapes()) > 100) {
      this.originError.set('Die Anteile der Rebsorten dürfen zusammen höchstens 100 % ergeben.');
      return;
    }
    this.originError.set(null);

    // Grapes suggested from outside (barcode) may not exist yet: create them only after confirmation.
    const missing = unknownNames(this.grapes(), this.varieties());
    if (missing.length > 0) {
      const ok = await this.confirm.ask({
        title: 'Neue Rebsorten anlegen?',
        message: `Diese Rebsorten gibt es noch nicht in deiner Liste: ${missing.join(', ')}. Sollen sie angelegt werden?`,
        confirmLabel: 'Anlegen und speichern',
      });
      if (!ok) return;
      this.saving.set(true);
      try {
        for (const name of missing) await this.api.createGrape(name);
        await this.loadGrapes();
      } catch (error) {
        this.toast.error(errorMessage(error));
        return;
      } finally {
        this.saving.set(false);
      }
    }

    const v = this.form.getRawValue();
    this.saved.emit({
      barcode: blankToNull(v.barcode),
      name: v.name.trim(),
      producer: blankToNull(v.producer),
      vintage: v.vintage,
      type: v.type,
      // Known entries by id; typed names go to the API, which reuses similar entries and creates the rest.
      countryId: this.selectedCountry()?.id ?? null,
      regionId: this.selectedRegion()?.id ?? null,
      countryName: this.selectedCountry() ? null : blankToNull(v.country),
      regionName: this.selectedRegion() ? null : blankToNull(v.region),
      grapes: toRequests(this.grapes(), this.varieties()),
      bottleSizeMl: v.bottleSizeMl,
      bottleForm: v.bottleForm,
      quantity: v.quantity,
      drinkFrom: v.drinkFrom,
      drinkUntil: v.drinkUntil,
      drinkPeak: v.drinkPeak,
      drinkSpread: v.drinkSpread,
      purchasePrice: v.purchasePrice,
      notes: blankToNull(v.notes),
    });
  }

  private async loadOrigins(): Promise<void> {
    try {
      this.countries.set(await this.api.listOrigins());
      this.lastCountryId = this.selectedCountry()?.id ?? null;
    } catch (error) {
      this.toast.error(errorMessage(error));
    }
  }

  private async refreshResolved(): Promise<void> {
    const run = ++this.resolveRun;
    const country = this.countryText().trim();
    if (!country) {
      this.resolved.set(null);
      return;
    }
    try {
      const result = await this.api.resolveOrigin({
        countryId: this.selectedCountry()?.id ?? null,
        country,
        region: this.regionText().trim() || null,
      });
      if (run === this.resolveRun) this.resolved.set(result);
    } catch {
      if (run === this.resolveRun) this.resolved.set(null); // the hint is optional; saving still works
    }
  }
}
