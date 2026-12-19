import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { ConfirmService } from '../../core/confirm.service';
import { errorMessage } from '../../core/errors';
import { distinctOptions } from '../../core/list-options';
import { ListView } from '../../core/list-model';
import { ListViewState } from '../../core/list-view-state';
import { Rack, RackSummary } from '../../core/models';
import { BARREL_SIZES, BarrelSize, RACK_TYPES, RackType, capacityOf, isBarrel, rackTypeLabel } from '../../core/rack-types';
import { ToastService } from '../../core/toast.service';
import { ListTable } from '../../shared/list-table';
import { Icon } from '../../shared/icon';
import { ListFilter } from '../../shared/list-filter';
import { Modal } from '../../shared/modal';
import { ViewSwitch } from '../../shared/view-switch';
import { CELLAR_SWITCH, SectionSwitch } from '../../shared/section-switch';
import { RackRow, rackFields, rackRows } from './racks.views';

interface RackDraft {
  id: string | null;
  name: string;
  height: number;
  width: number;
  type: RackType;
  barrelSize: BarrelSize;
  /** Bottles in the rack (a change to or from a barrel needs an empty rack). */
  occupied: number;
  /** Type when the dialog opened. */
  originalType: RackType;
}

const MAX_SIZE = 50;

/** Die Regale bieten keine Statistik; die Inhalte der Regale zeigt die Keller-Statistik. */
const RACK_VIEWS: readonly ListView[] = ['tiles', 'table'];

/** The user's wine racks: capacity, occupied and free slots; create, edit and delete. */
@Component({
  selector: 'app-racks',
  imports: [SectionSwitch, FormsModule, RouterLink, Icon, Modal, ViewSwitch, ListFilter, ListTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './racks.css',
  template: `
    <div class="page page-wide stack">
      <app-section-switch label="Keller" [items]="sectionSwitch" current="/racks" />
      <div class="page-head">
        <h1>Regale</h1>
        <a class="btn desktop-link" routerLink="/cellar-room"><app-icon name="cube" /> Kellerraum</a>
        <button type="button" class="btn btn-primary" (click)="startCreate()"><app-icon name="plus" /> Regal anlegen</button>
      </div>

      @if (error(); as text) {
        <div class="banner error" role="alert">
          {{ text }} <button type="button" class="btn-link" (click)="load()">Erneut laden</button>
        </div>
      }

      @if (racks().length > 0) {
        <div class="view-tools">
          <app-view-switch [view]="view.view()" [views]="views" (changed)="view.setView($event)" />
        </div>
        <app-list-filter [fields]="fields" [filter]="view.filter()" [on]="view.filterOn()" [options]="options()"
          (filterChange)="view.setFilter($event)" (toggle)="view.toggleFilter()" />
      }

      @if (loading()) {
        <p class="muted" role="status">Regale werden geladen …</p>
      } @else if (view.view() === 'table' && racks().length > 0) {
        @if (detailsError(); as text) {
          <div class="banner error" role="alert">
            {{ text }} <button type="button" class="btn-link" (click)="loadDetails()">Erneut laden</button>
          </div>
        } @else if (detailsLoading()) {
          <p class="muted" role="status">Belegung der Regale wird geladen …</p>
        }
        @defer {
          <app-list-table [rows]="rackRowsAll()" [fields]="fields" [filter]="view.activeFilter()" [link]="link"
            storageId="racks" label="Regale" fileName="regale.csv" (filterChange)="view.setFilter($event)" />
        } @placeholder {
          <p class="muted" role="status">Tabelle wird geladen …</p>
        }
      } @else if (filteredRacks().length === 0 && racks().length > 0) {
        <div class="empty">
          <h2>Keine passenden Einträge</h2>
          <p>Ändere die Filter.</p>
          <button type="button" class="btn" (click)="view.reset()">Filter zurücksetzen</button>
        </div>
      } @else if (racks().length === 0 && !error()) {
        <div class="empty">
          <app-icon name="rack" />
          <h2>Noch keine Regale</h2>
          <p>Bilde deine Weinregale mit Reihen und Spalten ab, um jeder Flasche ein Fach zu geben.</p>
          <button type="button" class="btn btn-primary" (click)="startCreate()">Regal anlegen</button>
        </div>
      } @else {
        <ul class="racks">
          @for (rack of filteredRacks(); track rack.id) {
            <li class="panel rack">
              <a class="main" [routerLink]="['/racks', rack.id]">
                <span class="name">{{ rack.name }}</span>
                <span class="muted">{{ typeLabel(rack) }} · {{ sizeLabel(rack) }} · {{ rack.capacity }} Fächer</span>
                <span class="fill" role="img"
                  [attr.aria-label]="rack.occupied + ' von ' + rack.capacity + ' Fächern belegt'">
                  <span class="bar" [style.width.%]="rack.capacity ? (rack.occupied / rack.capacity) * 100 : 0"></span>
                </span>
                <span class="counts">
                  <strong>{{ rack.occupied }}</strong> belegt · <strong>{{ rack.free }}</strong> frei
                </span>
              </a>
              <div class="tools">
                <button type="button" class="btn btn-small" (click)="startEdit(rack)">Bearbeiten</button>
                <button type="button" class="btn btn-small" [disabled]="busy()" (click)="remove(rack)">Löschen</button>
              </div>
            </li>
          }
        </ul>
      }
    </div>

    @if (draft(); as d) {
      <app-modal [label]="d.id ? 'Regal bearbeiten' : 'Regal anlegen'" (closed)="draft.set(null)">
        <h2>{{ d.id ? 'Regal bearbeiten' : 'Regal anlegen' }}</h2>
        <form class="stack" (ngSubmit)="save()">
          <div class="field">
            <label for="r-name">Name</label>
            <input id="r-name" name="name" autocomplete="off" required maxlength="100" placeholder="z. B. Keller links"
              [ngModel]="d.name" (ngModelChange)="patch({ name: $event })" />
          </div>
          <fieldset class="field">
            <legend>Regaltyp</legend>
            <div class="type-choice" role="radiogroup" aria-label="Regaltyp">
              @for (t of rackTypes; track t.value) {
                <button type="button" class="type-option" role="radio" [attr.aria-checked]="d.type === t.value"
                  [disabled]="!canSwitchTo(d, t.value)" (click)="patch({ type: t.value })">
                  <svg class="type-icon" viewBox="0 0 40 30" aria-hidden="true">
                    @switch (t.value) {
                      @case ('Closed') {
                        <rect x="2" y="2" width="36" height="26" fill="#5c3b21" />
                        <path d="M2 2h36v26H2zM2 10.7h36M2 19.3h36M14 2v26M26 2v26" fill="none" stroke="#c8915a" stroke-width="2" />
                      }
                      @case ('Open') {
                        <path d="M3 2v26M37 2v26M3 3h34M3 11h34M3 19h34M3 27h34" fill="none" stroke="#a8743f" stroke-width="2.5" />
                        <circle cx="10" cy="7" r="3" fill="#2f3a2a" /><circle cx="20" cy="15" r="3" fill="#2f3a2a" />
                      }
                      @case ('Metal') {
                        <path d="M3 2v26M37 2v26M3 10h34M3 19h34M3 28h34M12 2v26M20 2v26M28 2v26" fill="none" stroke="#55585c" stroke-width="1.2" />
                      }
                      @case ('Barrel') {
                        <ellipse cx="20" cy="15" rx="17" ry="13" fill="#4a2a14" stroke="#7a4a26" stroke-width="3" />
                        <path d="M5 15h30" stroke="#c8915a" stroke-width="2" />
                        <circle cx="15" cy="11" r="2.4" fill="#2f3a2a" /><circle cx="20" cy="11" r="2.4" fill="#2f3a2a" /><circle cx="25" cy="11" r="2.4" fill="#2f3a2a" />
                        <circle cx="17.5" cy="19" r="2.4" fill="#2f3a2a" /><circle cx="22.5" cy="19" r="2.4" fill="#2f3a2a" />
                      }
                    }
                  </svg>
                  <span class="type-name">{{ t.label }}</span>
                  <span class="type-hint muted">{{ t.hint }}</span>
                </button>
              }
            </div>
            @if (switchBlocked(d)) {
              <p class="muted small">Zwischen Weinfass und anderen Regaltypen kann nur gewechselt werden, wenn das Regal leer ist.</p>
            }
          </fieldset>
          @if (d.type === 'Barrel') {
          <div class="field">
            <label for="r-barrel">Fassgröße</label>
            <select id="r-barrel" name="barrelSize" [ngModel]="d.barrelSize" (ngModelChange)="patch({ barrelSize: $event })"
              [disabled]="d.occupied > 0 && d.originalType === 'Barrel'">
              @for (s of barrelSizes; track s.value) {
                <option [value]="s.value">{{ s.label }}</option>
              }
            </select>
          </div>
          } @else {
          <div class="field-grid">
            <div class="field">
              <label for="r-height">Höhe (Reihen)</label>
              <input id="r-height" name="height" type="number" inputmode="numeric" min="1" [max]="maxSize" required
                [ngModel]="d.height" (ngModelChange)="patch({ height: $event })" />
            </div>
            <div class="field">
              <label for="r-width">Breite (Spalten)</label>
              <input id="r-width" name="width" type="number" inputmode="numeric" min="1" [max]="maxSize" required
                [ngModel]="d.width" (ngModelChange)="patch({ width: $event })" />
            </div>
          </div>
          }
          <p class="muted">
            @if (d.type === 'Barrel') {
              Kapazität: {{ capacity(d) }} Flaschen – je {{ capacity(d) / 2 }} über und unter dem Fachboden, in Lagen aufeinander.
            } @else {
              Kapazität: {{ capacity(d) }} Fächer – jedes Fach fasst eine Flasche.
            }
          </p>
          <div class="actions">
            <button type="button" class="btn" (click)="draft.set(null)">Abbrechen</button>
            <button type="submit" class="btn btn-primary" [disabled]="busy() || !valid(d)">Speichern</button>
          </div>
        </form>
      </app-modal>
    }
  `,
})
export class Racks {
  protected readonly sectionSwitch = CELLAR_SWITCH;
  /** `?create=1` opens the "Regal anlegen" dialog right away (e.g. from the cellar list). */
  readonly create = input<string | undefined>();

  private readonly api = inject(ApiService);
  protected readonly fields = rackFields();
  protected readonly views = RACK_VIEWS;
  protected readonly view = new ListViewState<RackRow>({ id: 'racks', fields: this.fields, views: RACK_VIEWS });
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly maxSize = MAX_SIZE;
  protected readonly rackTypes = RACK_TYPES;
  protected readonly barrelSizes = BARREL_SIZES;
  protected readonly typeLabel = (rack: RackSummary) => rackTypeLabel(rack.type);
  protected readonly sizeLabel = (rack: RackSummary) =>
    isBarrel(rack) ? (rack.barrelSize === 'Large' ? 'groß' : 'klein') : `${rack.height} Reihen × ${rack.width} Spalten`;
  protected readonly racks = signal<RackSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly draft = signal<RackDraft | null>(null);

  /** Regaldetails (belegte Fächer mit Wein) für die Spalten Weinarten/Weine, nachgeladen. */
  private readonly details = signal<ReadonlyMap<string, Rack>>(new Map());
  protected readonly detailsLoading = signal(false);
  protected readonly detailsError = signal<string | null>(null);

  protected readonly rackRowsAll = computed(() => rackRows(this.racks(), this.details()));
  protected readonly options = computed(() => distinctOptions(this.fields, this.rackRowsAll()));
  protected readonly filteredRacks = computed(() => this.view.apply(this.rackRowsAll()));

  protected link = (rack: RackSummary): unknown[] => ['/racks', rack.id];

  constructor() {
    effect(() => {
      if (this.view.view() !== 'tiles' && this.racks().length > 0) void this.loadDetails();
    });
    void this.load();
    queueMicrotask(() => {
      if (this.create()) this.startCreate();
    });
  }

  /** Lädt die Details der Regale, die noch fehlen (einmal je Regal). */
  protected async loadDetails(): Promise<void> {
    const missing = this.racks().filter((r) => !this.details().has(r.id));
    if (missing.length === 0 || this.detailsLoading()) return;
    this.detailsLoading.set(true);
    this.detailsError.set(null);
    try {
      const loaded = await Promise.all(missing.map((r) => this.api.getRack(r.id)));
      this.details.update((old) => new Map([...old, ...loaded.map((r) => [r.id, r] as const)]));
    } catch (error) {
      this.detailsError.set(errorMessage(error));
    } finally {
      this.detailsLoading.set(false);
    }
  }

  protected async load(): Promise<void> {
    this.error.set(null);
    try {
      this.details.set(new Map());
      this.racks.set(await this.api.listRacks());
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected startCreate(): void {
    this.draft.set({ id: null, name: '', height: 5, width: 6, type: 'Closed', barrelSize: 'Small', occupied: 0, originalType: 'Closed' });
  }

  protected startEdit(rack: RackSummary): void {
    const type = rack.type ?? 'Closed';
    this.draft.set({
      id: rack.id,
      name: rack.name,
      height: type === 'Barrel' ? 5 : rack.height,
      width: type === 'Barrel' ? 6 : rack.width,
      type,
      barrelSize: rack.barrelSize ?? 'Small',
      occupied: rack.occupied,
      originalType: type,
    });
  }

  /** A filled rack can switch between closed, open and metal, but not to or from a barrel. */
  protected canSwitchTo(d: RackDraft, type: RackType): boolean {
    return d.occupied === 0 || (type === 'Barrel') === (d.originalType === 'Barrel');
  }

  protected switchBlocked(d: RackDraft): boolean {
    return this.rackTypes.some((t) => !this.canSwitchTo(d, t.value));
  }

  protected patch(change: Partial<RackDraft>): void {
    this.draft.update((d) => (d ? { ...d, ...change } : d));
  }

  protected capacity(d: RackDraft): number {
    if (d.type === 'Barrel') return capacityOf({ height: 0, width: 0, type: 'Barrel', barrelSize: d.barrelSize });
    return this.validSize(d) ? Number(d.height) * Number(d.width) : 0;
  }

  protected valid(d: RackDraft): boolean {
    return d.name.trim() !== '' && (d.type === 'Barrel' || this.validSize(d));
  }

  private validSize(d: RackDraft): boolean {
    const size = (n: number) => Number.isInteger(n) && n >= 1 && n <= MAX_SIZE;
    return size(Number(d.height)) && size(Number(d.width));
  }

  protected async save(): Promise<void> {
    const d = this.draft();
    if (!d || !this.valid(d)) return;
    const barrel = d.type === 'Barrel';
    const request = {
      name: d.name.trim(),
      height: barrel ? 0 : Number(d.height),
      width: barrel ? 0 : Number(d.width),
      type: d.type,
      barrelSize: barrel ? d.barrelSize : null,
    };
    this.busy.set(true);
    try {
      if (d.id) {
        await this.api.updateRack(d.id, request);
        this.toast.info('Regal gespeichert.');
      } else {
        await this.api.createRack(request);
        this.toast.info(`„${request.name}“ angelegt.`);
      }
      this.draft.set(null);
      await this.load();
    } catch (error) {
      this.toast.error(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async remove(rack: RackSummary): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Regal löschen?',
      message:
        rack.occupied > 0
          ? `„${rack.name}“ wird gelöscht. Die ${rack.occupied} Flasche(n) darin bleiben im Keller, sind dann aber keinem Fach mehr zugeordnet.`
          : `„${rack.name}“ wird gelöscht.`,
      confirmLabel: 'Löschen',
      danger: true,
    });
    if (!ok) return;
    this.busy.set(true);
    try {
      await this.api.deleteRack(rack.id);
      this.toast.info('Regal gelöscht.');
      await this.load();
    } catch (error) {
      this.toast.error(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
