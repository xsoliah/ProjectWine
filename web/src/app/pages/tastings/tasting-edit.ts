import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { CaptureCountsService } from '../../core/capture-counts.service';
import { ConfirmService } from '../../core/confirm.service';
import { errorMessage } from '../../core/errors';
import { AuthImage } from '../../core/images';
import { WINE_TYPES } from '../../core/labels';
import { CaptureDetail, CaptureQuota, GrapeEntry, GrapeVariety, TastingSuggestion, WineGrapeRequest, WineType } from '../../core/models';
import {
  EMPTY_TASTING,
  SUGGESTION_SOURCE_LABELS,
  TastingInitial,
  captureOrigins,
  captureToTastingInitial,
  catalogToTastingInitial,
  fromLocalInput,
  grapeText,
  lookupToSuggestion,
  parseAlcohol,
  suggestionLabel,
  suggestionToInitial,
  toLocalInput,
  tastingToInitial,
} from '../../core/tasting';
import { ToastService } from '../../core/toast.service';
import { sumPercent, toRequests, unknownNames } from '../../shared/grape-picker.logic';
import { GrapePicker } from '../../shared/grape-picker';
import { StarRating } from '../../shared/star-rating';

const SUGGEST_DELAY_MS = 250;
const MIN_QUERY_LENGTH = 2;
/** Tolerance for a clock that differs slightly from the server (same as the server's). */
const FUTURE_TOLERANCE_MS = 5 * 60_000;

/**
 * Tasting entry: new (from scratch or prefilled from a photo draft, `?draft=`) or edit (`/:id/edit`).
 * Typing producer or wine shows typo-tolerant suggestions from the user's own wines and tastings.
 */
@Component({
  selector: 'app-tasting-edit',
  imports: [FormsModule, RouterLink, GrapePicker, StarRating, AuthImage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .suggestions { margin: 0; padding: 0; list-style: none; border: 1px solid var(--line); border-radius: var(--radius-m); background: var(--surface); overflow: hidden; }
    .suggestions li + li { border-top: 1px solid var(--line); }
    .suggestions button { display: grid; gap: 2px; width: 100%; min-height: 2.75rem; padding: var(--space-2) var(--space-4); border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
    .suggestions button:hover, .suggestions button:focus-visible { background: color-mix(in srgb, var(--accent) 8%, transparent); }
    .suggestions button:has(.sug-label) { grid-template-columns: auto 1fr; column-gap: var(--space-3); align-items: center; }
    .suggestions .sug-label { grid-row: span 2; width: 2rem; height: 2.67rem; object-fit: cover; border-radius: 3px; }
    .suggestions .meta { color: var(--ink-soft); font-size: 0.8125rem; }
    .ai { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; margin-top: var(--space-2); }
    .ai .meta { color: var(--ink-soft); font-size: 0.8125rem; }
    .sug-title { font-size: 0.9375rem; font-weight: 600; margin: 0 0 var(--space-1); }
    .photo { display: flex; gap: var(--space-3); align-items: center; }
    .photo img { width: 5rem; height: 6.5rem; object-fit: contain; border-radius: var(--radius-s); background: var(--surface-2); }
    .danger { margin-right: auto; }
    .rating-row { display: flex; flex-wrap: wrap; gap: var(--space-3); align-items: center; }
  `,
  template: `
    <div class="page stack">
      <div class="page-head"><h1>{{ editing() ? 'Verkostung bearbeiten' : 'Verkostung erfassen' }}</h1></div>

      @if (loading()) {
        <p class="muted" role="status">Wird geladen …</p>
      } @else if (loadError(); as text) {
        <div class="banner error" role="alert">{{ text }} <a class="btn-link" routerLink="/tastings">Zum Verkostungsbuch</a></div>
      } @else {
        @if (origins(); as o) {
          <div class="banner" role="status">
            <div class="photo">
              @if (detail(); as d) {
                <img [appAuthImage]="d.summary.labelPreviewImageId ?? d.summary.frontImageId" alt="Foto des Etiketts" />
              }
              <div>
                Aus dem Foto erkannt – bitte prüfen.
                @if (o.label.length > 0) { <div>Vom Etikett: {{ o.label.join(', ') }}.</div> }
                @if (o.web.length > 0) { <div>Aus dem Web: {{ o.web.join(', ') }}.</div> }
              </div>
            </div>
          </div>
        }

        <form class="stack" (ngSubmit)="save()" novalidate>
          @if (showFields()) {
            <div class="field-grid">
              <div class="field">
                <label for="t-producer">Weingut</label>
                <input id="t-producer" name="producer" autocomplete="off" maxlength="200" [ngModel]="producer()"
                  (ngModelChange)="producer.set($event)" />
              </div>
              <div class="field">
                <label for="t-name">Weinbezeichnung</label>
                <input id="t-name" name="name" autocomplete="off" maxlength="200" [ngModel]="name()"
                  (ngModelChange)="name.set($event)" />
              </div>
            </div>
            <div><button type="button" class="btn-link" (click)="searchAgain()">Anderen Wein suchen</button></div>
          } @else {
            <div class="field">
              <label for="t-search">Wein</label>
              <input id="t-search" name="search" autocomplete="off" maxlength="200"
                placeholder="Weingut und Wein, z. B. Gesellmann Bela Rex" [ngModel]="query()"
                (ngModelChange)="query.set($event); typed()" />
            </div>
          }

          @if (!showFields() && query().trim()) {
            <section aria-label="Vorschläge" aria-live="polite">
              @if (suggestions().length > 0) { <p class="sug-title">Meintest du …?</p> }
              <ul class="suggestions">
                @for (s of suggestions(); track $index) {
                  <li>
                    <button type="button" (click)="pick(s)">
                      @if (s.labelImageId) {
                        <img class="sug-label" [appAuthImage]="s.labelImageId" [alt]="'Etikett von ' + (s.name ?? '')" loading="lazy" />
                      }
                      <span>{{ label(s) }}</span>
                      <span class="meta">{{ sourceLabel(s) }}@if (s.grapes.length > 0) { · {{ grapeNames(s) }} }</span>
                    </button>
                  </li>
                }
              </ul>
              @if (canAskAi()) {
                <div class="ai">
                  <button type="button" class="btn btn-small" [disabled]="aiBusy() || quota()?.remaining === 0" (click)="askAi()">
                    @if (aiBusy()) { <span class="spinner" aria-hidden="true"></span> Wird gesucht … } @else { Nichts Passendes? Mit KI suchen }
                  </button>
                  <span class="meta">Zählt zum Tageslimit@if (quota(); as q) { – heute noch {{ q.remaining }} }.</span>
                </div>
              }
              @if (aiError(); as text) { <p class="hint" role="alert">{{ text }}</p> }
              <div class="ai">
                <button type="button" class="btn btn-small" (click)="useAsTyped()">So übernehmen: „{{ query().trim() }}“</button>
                <span class="meta">Weingut und Bezeichnung kannst du danach noch trennen.</span>
              </div>
            </section>
          }

          <div class="field-grid">
            <div class="field">
              <label for="t-vintage">Jahrgang</label>
              <input id="t-vintage" name="vintage" type="number" inputmode="numeric" min="1800" [max]="currentYear"
                [ngModel]="vintage()" (ngModelChange)="vintage.set($event)" />
            </div>
            <div class="field">
              <label for="t-alcohol">Alkohol in %</label>
              <input id="t-alcohol" name="alcohol" inputmode="decimal" autocomplete="off" placeholder="z. B. 13,5"
                [ngModel]="alcohol()" (ngModelChange)="alcohol.set($event)" [attr.aria-invalid]="alcoholError() ? 'true' : null"
                aria-describedby="t-alcohol-hint" />
              @if (alcoholError()) { <span id="t-alcohol-hint" class="hint" role="alert">Bitte einen Wert zwischen 0 und 25 eingeben.</span> }
            </div>
            <div class="field">
              <label for="t-type">Weinart</label>
              <select id="t-type" name="type" [ngModel]="type()" (ngModelChange)="type.set($event)">
                <option value="">–</option>
                @for (t of types; track t.value) { <option [value]="t.value">{{ t.label }}</option> }
              </select>
            </div>
          </div>

          <app-grape-picker idPrefix="t-grapes" [varieties]="varieties()" [(entries)]="grapes"
            (created)="loadGrapes()" />

          <div class="field">
            <span class="label" id="t-rating-label">Bewertung</span>
            <div class="rating-row"><app-star-rating [value]="rating()" (valueChange)="rating.set($event)" /></div>
          </div>

          <div class="field-grid">
            <div class="field">
              <label for="t-time">Zeitpunkt</label>
              <input id="t-time" name="tastedAt" type="datetime-local" [max]="maxTime" [ngModel]="tastedAt()"
                (ngModelChange)="tastedAt.set($event)" [attr.aria-invalid]="timeError() ? 'true' : null" />
              @if (timeError()) { <span class="hint" role="alert">Der Zeitpunkt darf nicht in der Zukunft liegen.</span> }
            </div>
          </div>

          <div class="field">
            <label for="t-note">Notiz (optional)</label>
            <textarea id="t-note" name="note" rows="3" maxlength="500" [ngModel]="note()" (ngModelChange)="note.set($event)"></textarea>
          </div>

          @if (formError(); as text) { <div class="banner error" role="alert">{{ text }}</div> }

          <div class="actions">
            @if (editing()) {
              <button type="button" class="btn danger" [disabled]="busy()" (click)="remove()">Löschen</button>
            }
            <a class="btn" [routerLink]="draft() ? '/drafts' : '/tastings'">Abbrechen</a>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">Speichern</button>
          </div>
        </form>
      }
    </div>
  `,
})
export class TastingEdit {
  /** Route parameter of `/tastings/:id/edit`. */
  readonly id = input<string>();
  /** Query parameter `?draft=`: a finished photo draft with the target "tasting". */
  readonly draft = input<string>();
  /** Query parameter `?catalogWine=`: prefill with this catalog wine (from the add flow or the watchlist). */
  readonly catalogWine = input<string>();

  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly counts = inject(CaptureCountsService);

  protected readonly types = WINE_TYPES;
  protected readonly currentYear = new Date().getFullYear();
  protected readonly maxTime = toLocalInput(new Date(Date.now() + 24 * 3600_000));

  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly formError = signal<string | null>(null);
  protected readonly alcoholError = signal(false);
  protected readonly timeError = signal(false);
  protected readonly busy = signal(false);
  protected readonly editing = signal(false);
  protected readonly detail = signal<CaptureDetail | null>(null);
  protected readonly origins = signal<{ label: string[]; web: string[] } | null>(null);

  protected readonly producer = signal('');
  /** Linked catalog wine, set by picking a suggestion; cleared when the wine is typed freely. */
  protected readonly catalogWineId = signal<string | null>(null);
  protected readonly name = signal('');
  protected readonly vintage = signal<number | null>(null);
  protected readonly alcohol = signal('');
  protected readonly type = signal<WineType | ''>('');
  protected readonly grapes = signal<GrapeEntry[]>([]);
  protected readonly rating = signal<number | null>(null);
  protected readonly note = signal('');
  protected readonly tastedAt = signal(toLocalInput(new Date()));

  protected readonly varieties = signal<GrapeVariety[]>([]);
  protected readonly suggestions = signal<TastingSuggestion[]>([]);

  protected readonly quota = signal<CaptureQuota | null>(null);
  protected readonly aiBusy = signal(false);
  protected readonly aiError = signal<string | null>(null);
  /** The text of the single "Wein" search field (producer and wine together). */
  protected readonly query = signal('');
  protected readonly showFields = signal(false);
  /** The AI search is offered once something is typed and the server has an AI key. */
  protected readonly canAskAi = computed(() => this.quota()?.enabled === true && this.query().length >= 3);

  private timer: ReturnType<typeof setTimeout> | null = null;
  private searchId = 0;

  constructor() {
    this.api.getCaptureQuota().then((q) => this.quota.set(q)).catch(() => this.quota.set(null));
    inject(DestroyRef).onDestroy(() => this.timer && clearTimeout(this.timer));
    effect(() => {
      const id = this.id();
      const draft = this.draft();
      const catalogWine = this.catalogWine();
      untracked(() => void this.load(id, draft, catalogWine));
    });
  }

  protected label(s: TastingSuggestion): string {
    return suggestionLabel(s);
  }

  protected sourceLabel(s: TastingSuggestion): string {
    return SUGGESTION_SOURCE_LABELS[s.source];
  }

  protected grapeNames(s: TastingSuggestion): string {
    return grapeText(s.grapes);
  }

  protected async loadGrapes(): Promise<void> {
    try {
      this.varieties.set(await this.api.listGrapes());
    } catch (error) {
      this.toast.error(errorMessage(error));
    }
  }

  /** Called on every keystroke in producer or name: asks for suggestions after a short pause. */
  protected typed(): void {
    if (this.timer) clearTimeout(this.timer);
    this.aiError.set(null);
    const query = this.query().trim();
    const mine = ++this.searchId;
    if (query.length < MIN_QUERY_LENGTH) {
      this.suggestions.set([]);
      return;
    }
    this.timer = setTimeout(async () => {
      try {
        const found = await this.api.suggestTastings(query);
        if (mine === this.searchId) this.suggestions.set(found);
      } catch {
        if (mine === this.searchId) this.suggestions.set([]);
      }
    }, SUGGEST_DELAY_MS);
  }

  /** Asks the AI which wine is meant; the answer is shown as a suggestion the user can accept. */
  protected async askAi(): Promise<void> {
    const text = this.query().trim();
    if (text.length < 3 || this.aiBusy()) return;
    this.aiError.set(null);
    this.aiBusy.set(true);
    try {
      const found = lookupToSuggestion(await this.api.lookupTasting(text));
      this.suggestions.update((list) => [found, ...list]);
    } catch (error) {
      this.aiError.set(errorMessage(error));
    } finally {
      this.aiBusy.set(false);
      this.api.getCaptureQuota().then((q) => this.quota.set(q)).catch(() => undefined);
    }
  }

  protected pick(s: TastingSuggestion): void {
    this.searchId++;
    if (this.timer) clearTimeout(this.timer);
    this.suggestions.set([]);
    this.apply(suggestionToInitial(s));
    this.showFields.set(true);
  }

  /** No suggestion fits: the typed text becomes the wine name; producer and name can be split in the fields. */
  protected useAsTyped(): void {
    const text = this.query().trim();
    if (!text) return;
    this.searchId++;
    if (this.timer) clearTimeout(this.timer);
    this.suggestions.set([]);
    // Replaces the whole wine (like picking a suggestion), so nothing of a previously chosen wine stays behind.
    this.apply({ ...EMPTY_TASTING, name: text });
    this.showFields.set(true);
  }

  /** Back to the search field, starting from the current producer and name. */
  protected searchAgain(): void {
    this.query.set(`${this.producer()} ${this.name()}`.trim());
    this.showFields.set(false);
    this.typed();
  }

  protected async save(): Promise<void> {
    this.formError.set(null);
    // Typed in the search field but neither picked nor "übernommen": take the text as the wine name.
    if (!this.showFields() && this.query().trim()) this.useAsTyped();
    const alcohol = parseAlcohol(this.alcohol());
    this.alcoholError.set(alcohol === 'invalid');
    const tastedAt = fromLocalInput(this.tastedAt());
    const future = tastedAt !== null && new Date(tastedAt).getTime() > Date.now() + FUTURE_TOLERANCE_MS;
    this.timeError.set(future);
    if (alcohol === 'invalid' || future) return;
    if (!this.producer().trim() && !this.name().trim()) {
      this.formError.set('Bitte Weingut oder Weinbezeichnung angeben.');
      return;
    }

    if (sumPercent(this.grapes()) > 100) {
      this.formError.set('Die Anteile der Rebsorten dürfen zusammen höchstens 100 % ergeben.');
      return;
    }

    this.busy.set(true);
    try {
      const grapes = await this.grapeRequests();
      const request = {
        producer: this.producer().trim() || null,
        name: this.name().trim() || null,
        vintage: this.vintage(),
        alcoholPercent: alcohol,
        type: this.type() || null,
        grapes,
        rating: this.rating(),
        note: this.note().trim() || null,
        tastedAt,
        catalogWineId: this.catalogWineId(),
      };
      const id = this.id();
      if (id) {
        await this.api.updateTasting(id, request);
      } else {
        await this.api.createTasting({ ...request, fromCaptureId: this.draft() ?? null });
        if (this.draft()) void this.counts.refresh();
      }
      this.toast.info('Verkostung gespeichert.');
      await this.router.navigateByUrl('/tastings');
    } catch (error) {
      this.formError.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async remove(): Promise<void> {
    const id = this.id();
    if (!id) return;
    const ok = await this.confirm.ask({
      title: 'Verkostung löschen?',
      message: 'Der Eintrag verschwindet aus dem Verkostungsbuch und der Statistik.',
      confirmLabel: 'Löschen',
      danger: true,
    });
    if (!ok) return;
    this.busy.set(true);
    try {
      await this.api.deleteTasting(id);
      this.toast.info('Verkostung gelöscht.');
      await this.router.navigateByUrl('/tastings');
    } catch (error) {
      this.formError.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  /** Grapes suggested from outside (photo) may not exist yet: they are created now, on save. */
  private async grapeRequests(): Promise<WineGrapeRequest[]> {
    for (const name of unknownNames(this.grapes(), this.varieties())) await this.api.createGrape(name);
    await this.loadGrapes();
    return toRequests(this.grapes(), this.varieties());
  }

  private apply(initial: TastingInitial): void {
    this.producer.set(initial.producer);
    this.name.set(initial.name);
    this.vintage.set(initial.vintage);
    this.alcohol.set(initial.alcohol);
    this.type.set(initial.type ?? '');
    this.grapes.set(initial.grapes);
    this.catalogWineId.set(initial.catalogWineId ?? null);
  }

  private async load(id: string | undefined, draft: string | undefined, catalogWine?: string): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);
    this.editing.set(!!id);
    this.showFields.set(!!id || !!draft || !!catalogWine);
    this.detail.set(null);
    this.origins.set(null);
    try {
      await this.loadGrapes();
      if (id) {
        const t = await this.api.getTasting(id);
        this.apply(tastingToInitial(t));
        this.rating.set(t.rating);
        this.note.set(t.note ?? '');
        this.tastedAt.set(toLocalInput(t.tastedAt));
      } else if (draft) {
        const d = await this.api.getCapture(draft);
        if (d.summary.status !== 'Ready') {
          this.loadError.set('Dieser Entwurf ist noch nicht fertig recherchiert.');
          return;
        }
        this.detail.set(d);
        this.origins.set(captureOrigins(d));
        this.apply(captureToTastingInitial(d));
      } else if (catalogWine) {
        this.apply(catalogToTastingInitial(await this.api.getCatalogWine(catalogWine)));
      }
    } catch (error) {
      this.loadError.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}
