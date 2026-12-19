import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/errors';
import { wineTitle } from '../../core/format';
import { Rack, RackSlot, RackSummary, ShelfPhoto, Wine } from '../../core/models';
import { AuthImage } from '../../core/images';
import {
  Cell,
  LAST_RACK_KEY,
  occupiedInRow,
  rowEntries,
  slotAt,
  webglAvailable,
} from '../../core/racks';
import { isBarrel, rackTypeLabel, rowName, rowWidth, sizeText, slotName } from '../../core/rack-types';
import { StorageService } from '../../core/storage.service';
import { ToastService } from '../../core/toast.service';
import { ConsumeDialog } from '../../shared/consume-dialog';
import { Icon } from '../../shared/icon';
import { Modal } from '../../shared/modal';
import { BottleSheet, wineDetails } from '../../shared/bottle-sheet';
import { Rack3d } from '../../shared/rack-3d';
import { focusKeyAction, neighborSlot, rowPosition } from '../../shared/rack-3d-look';
import { TypeBadge } from '../../shared/type-badge';
import { LatestRequest } from '../../shared/latest-request';

type View = 'grid' | '3d';

/**
 * One rack: as a grid (default) or, optionally, in 3D. Tapping a slot opens its actions
 * (place, move, take out, drink/sell/gift); in 3D a tap selects a row and lists its slots.
 */
@Component({
  selector: 'app-rack-detail',
  imports: [RouterLink, Icon, Modal, TypeBadge, ConsumeDialog, Rack3d, BottleSheet, AuthImage],
  host: { '(document:keydown)': 'onKey($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './rack-detail.html',
  styleUrl: './rack-detail.css',
})
export class RackDetail {
  readonly id = input.required<string>();
  /** `?view=3d` opens the 3D view; anything else the grid. */
  readonly view = input<string | undefined>();
  /** `?from=cellar`: came from the cellar list via "In 3D ansehen" (then with its search `q` and type filter). */
  readonly from = input<string | undefined>();
  readonly q = input<string | undefined>();
  readonly type = input<string | undefined>();
  /** Serialized filter of the cellar list (`?f=`), passed back on "Zurück zur Liste". */
  readonly f = input<string | undefined>();
  /** `?place=<wineId>`: choose a free slot for a bottle of this wine. */
  readonly place = input<string | undefined>();

  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly storage = inject(StorageService);
  private readonly toast = inject(ToastService);

  protected readonly rack = signal<Rack | null>(null);
  protected readonly racks = signal<RackSummary[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);

  protected readonly webgl = webglAvailable();
  private readonly contextLost = signal(false);
  protected readonly mode = computed<View>(() => (this.view() === '3d' && this.can3d() ? '3d' : 'grid'));
  protected readonly can3d = computed(() => this.webgl && !this.contextLost());

  protected readonly selectedRow = signal<number | null>(null);
  protected readonly rowList = computed(() => {
    const rack = this.rack();
    const row = this.selectedRow();
    return rack && row !== null ? rowEntries(rack, row) : [];
  });
  /** Slot whose bottle the 3D view is zoomed onto (its description sheet is open). */
  protected readonly focusedId = signal<string | null>(null);
  protected readonly focusedSlot = computed(() => {
    const id = this.focusedId();
    return id ? (this.rack()?.slots.find((s) => s.id === id) ?? null) : null;
  });
  /** Full wine of the focused bottle (origin, grapes, drinking window, note); loaded after the zoom starts. */
  protected readonly focusedWine = signal<Wine | null>(null);
  protected readonly focusedDetails = computed(() => {
    const wine = this.focusedWine();
    return wine ? wineDetails(wine) : null;
  });
  protected readonly focusedPosition = computed(() => {
    const rack = this.rack();
    const slot = this.focusedSlot();
    return rack && slot ? rowPosition(rack.slots, slot) : null;
  });
  protected readonly hasPrev = computed(() => this.neighbor('prev') !== null);
  protected readonly hasNext = computed(() => this.neighbor('next') !== null);
  private readonly wineRequest = new LatestRequest();
  private readonly sheet = viewChild<BottleSheet>('sheet');

  protected readonly rows = computed(() => {
    const rack = this.rack();
    return rack
      ? Array.from({ length: rack.height }, (_, i) => ({ row: i + 1, occupied: occupiedInRow(rack, i + 1) }))
      : [];
  });
  protected readonly columns = computed(() => Array.from({ length: this.rack()?.width ?? 0 }, (_, i) => i + 1));

  /** Slot whose actions are shown. */
  protected readonly active = signal<Cell | null>(null);
  protected readonly activeSlot = computed(() => {
    const rack = this.rack();
    const cell = this.active();
    return rack && cell ? slotAt(rack, cell.row, cell.column) : null;
  });
  /** Wines with bottles that lie in no slot yet (offered for a free slot). */
  protected readonly unplacedWines = signal<Wine[]>([]);

  /** Bottle being moved: the next tap on a free slot (in any rack) is the target. */
  protected readonly moving = signal<{ slot: RackSlot; fromRack: string } | null>(null);
  /** Wine of `?place=`, while choosing a slot for it. */
  protected readonly placing = signal<Wine | null>(null);
  protected readonly consuming = signal<{ slot: RackSlot; label: string } | null>(null);

  constructor() {
    effect(() => {
      const id = this.id();
      this.selectedRow.set(null);
      this.clearFocus();
      this.active.set(null);
      void this.load(id);
    });
    effect(() => {
      const wineId = this.place();
      void this.loadPlacing(wineId ?? null);
    });
    void this.loadRacks();
    void this.loadShelfPhotos();
  }

  /** Open shelf photos: their slots show "Foto, noch nicht erfasst". */
  protected readonly shelfPhotos = signal<ShelfPhoto[]>([]);

  private async loadShelfPhotos(): Promise<void> {
    try {
      this.shelfPhotos.set(await this.api.listShelfPhotos());
    } catch {
      // Optional marker; the rack works without it.
    }
  }

  protected photoAt(row: number, column: number): ShelfPhoto | null {
    const id = this.rack()?.id;
    return this.shelfPhotos().find((p) => p.rackId === id && p.slots.some((s) => s.row === row && s.column === column)) ?? null;
  }

  protected slotAt(row: number, column: number): RackSlot | null {
    const rack = this.rack();
    return rack ? slotAt(rack, row, column) : null;
  }

  /** "Reihe 2, Spalte 3" or, in a barrel, "oben, Lage 1, Position 2". */
  protected slotName(row: number, column: number): string {
    const rack = this.rack();
    return rack ? slotName(rack, row, column) : `Reihe ${row}, Spalte ${column}`;
  }

  protected rowName(row: number): string {
    const rack = this.rack();
    return rack ? rowName(rack, row) : `Reihe ${row}`;
  }

  protected rowWidth(row: number): number {
    const rack = this.rack();
    return rack ? rowWidth(rack, row) : 0;
  }

  protected readonly barrel = computed(() => {
    const rack = this.rack();
    return !!rack && isBarrel(rack);
  });

  protected readonly sizeText = computed(() => {
    const rack = this.rack();
    if (!rack) return '';
    return isBarrel(rack) ? sizeText(rack) : `${rackTypeLabel(rack.type)} · ${sizeText(rack)}`;
  });

  /** Barrel layers as rows of their own length; `shelfBefore` marks the first layer under the shelf board. */
  protected readonly barrelRows = computed(() => {
    const rack = this.rack();
    if (!rack || !isBarrel(rack)) return [];
    const half = rack.height / 2;
    return Array.from({ length: rack.height }, (_, i) => ({
      row: i + 1,
      name: rowName(rack, i + 1),
      shelfBefore: i === half,
      columns: Array.from({ length: rowWidth(rack, i + 1) }, (_, c) => c + 1),
    }));
  });

  protected wineLabel(slot: RackSlot): string {
    return wineTitle(slot.wine);
  }

  protected cellLabel(row: number, column: number): string {
    const slot = this.slotAt(row, column);
    return `${this.slotName(row, column)}: ${slot ? wineTitle(slot.wine) : 'frei'}`;
  }

  protected setView(view: View): void {
    this.selectedRow.set(null);
    this.clearFocus();
    void this.router.navigate([], {
      queryParams: { view: view === '3d' ? '3d' : null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected switchRack(id: string): void {
    void this.router.navigate(['/racks', id], { queryParamsHandling: 'merge' });
  }

  protected backToCellar(): void {
    void this.router.navigate(['/cellar'], {
      queryParams: { q: this.q() || null, type: this.type() || null, f: this.f() || null },
    });
  }

  protected onContextLost(): void {
    this.contextLost.set(true);
    this.toast.error('Die 3D-Ansicht wurde vom Browser beendet. Das Regal wird als Raster angezeigt.');
  }

  protected selectRow(row: number): void {
    this.clearFocus();
    this.selectedRow.set(row);
  }

  /** Zooms onto a bottle (selecting its row) and opens its description sheet. */
  protected focusSlot(slot: RackSlot): void {
    const opening = this.focusedId() === null;
    this.selectedRow.set(slot.row);
    this.focusedId.set(slot.id);
    void this.loadFocusedWine(slot.wine.id);
    // Opening the sheet moves the keyboard focus to its heading; moving between bottles keeps it on the pressed button.
    if (opening) setTimeout(() => this.sheet()?.focusTitle());
  }

  protected clearFocus(): void {
    this.focusedId.set(null);
    this.focusedWine.set(null);
    this.wineRequest.cancel();
  }

  /** Moves the zoom to the previous/next bottle of the row (nothing at the ends of the row). */
  protected step(direction: 'prev' | 'next'): void {
    const target = this.neighbor(direction);
    if (target) this.focusSlot(target);
  }

  private neighbor(direction: 'prev' | 'next'): RackSlot | null {
    const rack = this.rack();
    const slot = this.focusedSlot();
    return rack && slot ? neighborSlot(rack.slots, slot, direction) : null;
  }

  protected onKey(event: KeyboardEvent): void {
    if (!this.focusedSlot()) return;
    const tag = (event.target as HTMLElement | null)?.tagName;
    const action = focusKeyAction(event.key, tag, this.active() !== null || this.consuming() !== null);
    if (!action) return;
    if (action === 'close') this.clearFocus();
    else this.step(action);
    event.preventDefault();
  }

  /** Loads the full wine for the sheet; an answer to an earlier request is discarded, a failure keeps the short details. */
  private async loadFocusedWine(id: string): Promise<void> {
    if (this.focusedWine()?.id !== id) this.focusedWine.set(null);
    // On failure the sheet keeps name, producer, vintage and type from the slot.
    await this.wineRequest.run(() => this.api.getWine(id), (wine) => this.focusedWine.set(wine));
  }

  /** A tap on a slot (grid, row panel): completes a move/placement or opens the slot actions. */
  protected async onCell(row: number, column: number): Promise<void> {
    const rack = this.rack();
    if (!rack || this.busy()) return;
    const slot = slotAt(rack, row, column);

    const moving = this.moving();
    if (moving) {
      if (slot?.id === moving.slot.id) return;
      if (slot) {
        this.toast.error(`${this.slotName(row, column)} ist bereits belegt. Bitte ein freies Fach wählen.`);
        return;
      }
      await this.run(async () => {
        this.rack.set(await this.api.moveBottle(moving.slot.id, rack.id, row, column));
        this.moving.set(null);
        this.toast.info(`Umgelagert nach ${this.slotName(row, column)}.`);
        void this.loadRacks();
      });
      return;
    }

    const placing = this.placing();
    if (placing && !slot) {
      await this.placeWine(placing, row, column);
      return;
    }

    this.active.set({ row, column });
    if (!slot) void this.loadUnplacedWines();
  }

  protected async placeWine(wine: Wine, row: number, column: number): Promise<void> {
    const rack = this.rack();
    if (!rack) return;
    await this.run(async () => {
      this.rack.set(await this.api.placeBottle(rack.id, wine.id, row, column));
      this.active.set(null);
      this.toast.info(`„${wine.name}“ in ${this.slotName(row, column)} eingelagert.`);
      void this.loadRacks();
      if (this.placing()?.id === wine.id) {
        const updated = await this.api.getWine(wine.id);
        if (updated.unplacedCount > 0) {
          this.placing.set(updated);
        } else {
          this.stopPlacing();
        }
      }
    });
  }

  protected startMove(slot: RackSlot): void {
    this.moving.set({ slot, fromRack: this.rack()?.name ?? '' });
    this.active.set(null);
  }

  protected async takeOut(slot: RackSlot): Promise<void> {
    await this.run(async () => {
      this.rack.set(await this.api.removeBottle(slot.id));
      this.active.set(null);
      this.toast.info(`„${slot.wine.name}“ aus dem Fach genommen – die Flasche bleibt im Keller.`);
      void this.loadRacks();
    });
  }

  protected startConsume(slot: RackSlot): void {
    this.consuming.set({ slot, label: `${this.rack()?.name} – ${this.slotName(slot.row, slot.column)}` });
    this.active.set(null);
  }

  protected async onConsumed(): Promise<void> {
    this.consuming.set(null);
    await this.load(this.id());
    void this.loadRacks();
  }

  protected stopPlacing(): void {
    this.placing.set(null);
    void this.router.navigate([], { queryParams: { place: null }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    try {
      await action();
    } catch (error) {
      this.toast.error(errorMessage(error));
      await this.load(this.id());
    } finally {
      this.busy.set(false);
    }
  }

  private async load(id: string): Promise<void> {
    this.error.set(null);
    try {
      const rack = await this.api.getRack(id);
      if (id !== this.id()) return;
      this.rack.set(rack);
      void this.storage.set(LAST_RACK_KEY, rack.id);
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  private async loadRacks(): Promise<void> {
    try {
      this.racks.set(await this.api.listRacks());
    } catch {
      // The selector is optional; errors of the rack itself are shown by load().
    }
  }

  private async loadPlacing(wineId: string | null): Promise<void> {
    if (!wineId) {
      this.placing.set(null);
      return;
    }
    try {
      const wine = await this.api.getWine(wineId);
      this.placing.set(wine.unplacedCount > 0 ? wine : null);
      if (wine.unplacedCount === 0) this.toast.info(`Alle Flaschen von „${wine.name}“ sind bereits eingelagert.`);
    } catch (error) {
      this.toast.error(errorMessage(error));
    }
  }

  private async loadUnplacedWines(): Promise<void> {
    try {
      const wines = await this.api.listWines({ search: '', type: null });
      this.unplacedWines.set(wines.filter((w) => w.unplacedCount > 0));
    } catch (error) {
      this.toast.error(errorMessage(error));
    }
  }
}
