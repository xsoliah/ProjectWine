import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { readBarcodeFromImage } from '../../core/barcode-image-reader';
import { errorMessage } from '../../core/errors';
import { Rack, ShelfSlot } from '../../core/models';
import { preparePhoto } from '../../core/photo';
import { rowWidth } from '../../core/rack-types';
import { ShelfSlotState, describeSlots, formatDateTime, nextFreeSlot, slotState, slotsFor } from '../../core/shelf-slots';
import { RackCache } from '../../core/shelf-store';
import { ShelfSyncService, occupancyOf } from '../../core/shelf-sync.service';
import { StorageService } from '../../core/storage.service';
import { ToastService } from '../../core/toast.service';
import { Icon } from '../../shared/icon';
import { Stepper } from '../../shared/stepper';

interface Photo {
  blob: Blob;
  url: string;
}

const LAST_SHELF_RACK_KEY = 'lastShelfRackId';

/**
 * Quick capture in the cellar ("Regal fotografieren"): rack and slot, label photo(s), number of bottles - saved on
 * the device, uploaded when there is a connection. No form, no research.
 */
@Component({
  selector: 'app-shelf-capture',
  imports: [RouterLink, Icon, Stepper],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './shelf-capture.css',
  template: `
    <div class="page stack">
      <div class="page-head">
        <h1>Regal fotografieren</h1>
        <a class="btn" routerLink="/shelf-photos">
          Regalfotos
          @if (sync.pendingCount() > 0) { <span class="pill" [attr.aria-label]="sync.pendingCount() + ' nicht hochgeladen'">{{ sync.pendingCount() }}</span> }
        </a>
      </div>

      <p class="status muted" role="status">
        @if (!sync.online()) { <strong class="offline">Offline</strong> – Aufnahmen bleiben auf dem Gerät. }
        @if (sync.pendingCount() > 0) {
          {{ sync.pendingCount() }} {{ sync.pendingCount() === 1 ? 'Aufnahme' : 'Aufnahmen' }} noch nicht hochgeladen
          @if (sync.uploading()) { <span class="spinner" aria-hidden="true"></span> wird hochgeladen … }
        } @else if (sync.online()) { Alles hochgeladen. }
        @if (cache(); as c) { @if (!fresh()) { · Regale: Stand vom {{ when(c.savedAt) }} } }
      </p>

      @if (loading()) {
        <p class="muted" role="status">Regale werden geladen …</p>
      } @else if (error(); as text) {
        <div class="banner error" role="alert">{{ text }} <button type="button" class="btn-link" (click)="load()">Erneut versuchen</button></div>
      } @else if (!cache()) {
        <div class="banner" role="alert">
          Die Regale müssen einmal online geladen werden, damit du offline ein Fach wählen kannst.
          <button type="button" class="btn-link" (click)="load()">Erneut versuchen</button>
        </div>
      } @else if (racks().length === 0) {
        <div class="empty">
          <app-icon name="rack" />
          <h2>Noch kein Regal</h2>
          <p>Lege zuerst ein Regal an, dann kannst du die Etiketten fachweise fotografieren.</p>
          <a class="btn btn-primary" routerLink="/racks">Regal anlegen</a>
        </div>
      } @else {
        <section class="panel stack" aria-labelledby="slot-title">
          <h2 id="slot-title">Fach</h2>
          <div class="field">
            <label for="shelf-rack">Regal</label>
            <select id="shelf-rack" [value]="rack()?.id" (change)="selectRack($any($event.target).value)">
              @for (r of racks(); track r.id) { <option [value]="r.id">{{ r.name }}</option> }
            </select>
          </div>
          @if (rack(); as r) {
            <div class="grid" role="grid" [attr.aria-label]="'Fächer von ' + r.name">
              @for (row of rows(); track row) {
                <div class="grid-row" role="row">
                  <span class="row-no" aria-hidden="true">{{ row }}</span>
                  @for (column of columns(row); track column) {
                    <button type="button" role="gridcell" class="cell" [attr.data-state]="state(row, column)"
                      [class.chosen]="isChosen(row, column)" [attr.aria-pressed]="isChosen(row, column)"
                      [attr.aria-label]="'Reihe ' + row + ', Spalte ' + column + stateLabel(row, column)"
                      (click)="choose({ row, column })">{{ column }}</button>
                  }
                </div>
              }
            </div>
            <p class="legend muted small">
              <span class="dot free"></span> frei <span class="dot occupied"></span> belegt <span class="dot photo"></span> Foto vorhanden
            </p>
            @if (slot(); as s) {
              <p><strong>{{ describe(chosenSlots()) }}</strong>
                @if (chosenSlots().length < bottles()) { <span class="muted"> – in der Reihe ist nur Platz für {{ chosenSlots().length }}</span> }
              </p>
              @if (slotWarning(); as w) { <p class="banner warn" role="alert">{{ w }}</p> }
            } @else {
              <p class="muted">Tippe auf ein Fach.</p>
            }
          }
        </section>

        <section class="panel stack" aria-labelledby="photo-title">
          <h2 id="photo-title">Etikett</h2>
          <div class="photos">
            <div class="photo">
              <span class="label">Vorderetikett *</span>
              @if (front(); as p) {
                <img [src]="p.url" alt="Foto des Vorderetiketts" />
                <button type="button" class="btn btn-small" (click)="frontInput.click()">Neu aufnehmen</button>
              } @else {
                <button type="button" class="btn btn-primary take" [disabled]="preparing()" (click)="frontInput.click()">
                  <app-icon name="camera" /> Foto aufnehmen
                </button>
              }
              <input #frontInput type="file" accept="image/*" capture="environment" hidden (change)="pick($event, 'front')" />
            </div>
            <div class="photo">
              <span class="label">Rückenetikett (optional)</span>
              @if (back(); as p) {
                <img [src]="p.url" alt="Foto des Rückenetiketts" />
                <div class="row">
                  <button type="button" class="btn btn-small" (click)="backInput.click()">Neu aufnehmen</button>
                  <button type="button" class="btn btn-small" (click)="clearBack()">Entfernen</button>
                </div>
              } @else {
                <button type="button" class="btn take" [disabled]="preparing()" (click)="backInput.click()">
                  <app-icon name="camera" /> Zweites Foto
                </button>
              }
              <input #backInput type="file" accept="image/*" capture="environment" hidden (change)="pick($event, 'back')" />
            </div>
          </div>
          @if (barcode(); as code) { <p class="muted small">Barcode auf dem Foto erkannt: {{ code }}</p> }
          <app-stepper [(value)]="bottles" [min]="1" [max]="99" label="Anzahl Flaschen" />
          <button type="button" class="btn btn-primary save" [disabled]="!canSave()" (click)="save()">
            Speichern und nächstes Fach
          </button>
        </section>
      }
    </div>
  `,
})
export class ShelfCapture {
  protected readonly sync = inject(ShelfSyncService);
  private readonly storage = inject(StorageService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly cache = signal<RackCache | null>(null);
  protected readonly fresh = signal(false);
  protected readonly rack = signal<Rack | null>(null);
  protected readonly slot = signal<ShelfSlot | null>(null);
  protected readonly front = signal<Photo | null>(null);
  protected readonly back = signal<Photo | null>(null);
  protected readonly barcode = signal<string | null>(null);
  protected readonly bottles = signal(1);
  protected readonly preparing = signal(false);
  protected readonly saving = signal(false);

  protected readonly racks = computed(() => this.cache()?.racks ?? []);
  protected readonly occupancy = computed(() => {
    const rack = this.rack();
    return rack ? occupancyOf(rack, [...(this.cache()?.photos ?? []), ...this.sync.uploaded()], this.sync.pending()) : null;
  });
  protected readonly rows = computed(() => Array.from({ length: this.rack()?.height ?? 0 }, (_, i) => i + 1));
  protected readonly chosenSlots = computed(() => {
    const rack = this.rack(), occupancy = this.occupancy(), slot = this.slot();
    return rack && occupancy && slot ? slotsFor(rack, occupancy, slot, this.bottles()) : [];
  });
  protected readonly slotWarning = computed(() => {
    const slot = this.slot(), occupancy = this.occupancy();
    if (!slot || !occupancy) return null;
    const s = slotState(occupancy, slot.row, slot.column);
    if (s === 'photo') return 'Für dieses Fach gibt es schon ein Foto.';
    if (s === 'occupied') return 'In diesem Fach liegt laut Regal schon eine Flasche.';
    return null;
  });
  protected readonly canSave = computed(() => !!this.front() && !!this.slot() && !this.preparing() && !this.saving());
  protected readonly describe = describeSlots;
  protected readonly when = formatDateTime;

  constructor() {
    void this.load();
    inject(DestroyRef).onDestroy(() => {
      this.release(this.front());
      this.release(this.back());
    });
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const { cache, fresh } = await this.sync.racks();
      this.cache.set(cache);
      this.fresh.set(fresh);
      const last = await this.storage.get(LAST_SHELF_RACK_KEY);
      const racks = cache?.racks ?? [];
      const keep = this.rack()?.id ?? last;
      this.setRack(racks.find((r) => r.id === keep) ?? racks[0] ?? null);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected selectRack(id: string): void {
    this.setRack(this.racks().find((r) => r.id === id) ?? null);
    if (id) void this.storage.set(LAST_SHELF_RACK_KEY, id);
  }

  private setRack(rack: Rack | null): void {
    this.rack.set(rack);
    const occupancy = this.occupancy();
    this.slot.set(rack && occupancy ? nextFreeSlot(rack, occupancy, null) : null);
  }

  protected columns(row: number): number[] {
    const rack = this.rack();
    return rack ? Array.from({ length: rowWidth(rack, row) }, (_, i) => i + 1) : [];
  }

  protected state(row: number, column: number): ShelfSlotState {
    const occupancy = this.occupancy();
    return occupancy ? slotState(occupancy, row, column) : 'free';
  }

  protected stateLabel(row: number, column: number): string {
    const s = this.state(row, column);
    return s === 'occupied' ? ', belegt' : s === 'photo' ? ', Foto vorhanden' : ', frei';
  }

  protected isChosen(row: number, column: number): boolean {
    return this.chosenSlots().some((s) => s.row === row && s.column === column);
  }

  protected choose(slot: ShelfSlot): void {
    this.slot.set(slot);
  }

  protected async pick(event: Event, which: 'front' | 'back'): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.preparing.set(true);
    // Read the barcode from the original before shrinking (offline, on the device); nothing found is fine.
    void readBarcodeFromImage(file).then((found) => {
      if (found && !this.barcode()) this.barcode.set(found);
    }).catch(() => undefined);
    try {
      const blob = await preparePhoto(file);
      const target = which === 'front' ? this.front : this.back;
      this.release(target());
      target.set({ blob, url: URL.createObjectURL(blob) });
    } catch {
      this.toast.error('Das Foto konnte nicht gelesen werden. Bitte ein anderes Foto wählen.');
    } finally {
      this.preparing.set(false);
    }
  }

  protected clearBack(): void {
    this.release(this.back());
    this.back.set(null);
  }

  protected async save(): Promise<void> {
    const rack = this.rack(), front = this.front(), slots = this.chosenSlots();
    if (!rack || !front || slots.length === 0) return;
    this.saving.set(true);
    try {
      await this.sync.add({
        rack, slots, bottleCount: this.bottles(), barcode: this.barcode(),
        front: front.blob, back: this.back()?.blob ?? null,
      });
      this.toast.info(`Gespeichert: ${describeSlots(slots)}`);
      // Ready for the next slot: empty mask, next free slot of the same rack.
      this.release(this.front());
      this.release(this.back());
      this.front.set(null);
      this.back.set(null);
      this.barcode.set(null);
      this.bottles.set(1);
      const occupancy = this.occupancy();
      this.slot.set(occupancy ? nextFreeSlot(rack, occupancy, slots[slots.length - 1]) : null);
    } catch (error) {
      this.toast.error(`Die Aufnahme konnte nicht gespeichert werden: ${errorMessage(error)}`);
    } finally {
      this.saving.set(false);
    }
  }

  private release(photo: Photo | null): void {
    if (photo) URL.revokeObjectURL(photo.url);
  }
}
