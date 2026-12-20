import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { CaptureCountsService } from '../../core/capture-counts.service';
import { ConfirmService } from '../../core/confirm.service';
import { errorMessage } from '../../core/errors';
import { AuthImage } from '../../core/images';
import { CatalogWine, ShelfPhoto } from '../../core/models';
import { describeSlots, formatDateTime } from '../../core/shelf-slots';
import { PendingShelfPhoto } from '../../core/shelf-store';
import { ShelfSyncService, isOffline } from '../../core/shelf-sync.service';
import { ToastService } from '../../core/toast.service';
import { CatalogSearch } from '../../shared/catalog-search';
import { Icon } from '../../shared/icon';
import { Modal } from '../../shared/modal';

const REFRESH_MS = 5000;

const STATE_LABELS: Record<ShelfPhoto['state'], string> = {
  Open: 'Offen',
  Researching: 'Recherche läuft',
  Ready: 'Entwurf bereit',
  Failed: 'Recherche fehlgeschlagen',
};

/** One row of the list: still on the device, or on the server. */
type Entry =
  | { kind: 'local'; key: string; photo: PendingShelfPhoto; url: string }
  | { kind: 'server'; key: string; photo: ShelfPhoto };

/** Shelf photos from the cellar: research them, assign an existing wine, or discard them. */
@Component({
  selector: 'app-shelf-photos',
  imports: [RouterLink, Icon, AuthImage, CatalogSearch, Modal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './shelf-photos.css',
  template: `
    <div class="page stack">
      <div class="page-head">
        <h1>Regalfotos</h1>
        <a class="btn btn-primary" routerLink="/shelf-capture"><app-icon name="camera" /> Regal fotografieren</a>
      </div>
      <p class="muted intro">
        Im Keller schnell fotografiert – hier erfasst du die Weine in Ruhe: Recherche starten, einem vorhandenen Wein
        zuordnen oder verwerfen. Beim Übernehmen kommen die Flaschen direkt ins fotografierte Fach.
      </p>

      @if (error(); as text) {
        <div class="banner error" role="alert">{{ text }} <button type="button" class="btn-link" (click)="load()">Erneut laden</button></div>
      }
      @if (offline()) {
        <div class="banner" role="status">Offline – angezeigt werden nur die Aufnahmen auf diesem Gerät.</div>
      }

      @if (loading()) {
        <p class="muted" role="status">Regalfotos werden geladen …</p>
      } @else if (entries().length === 0) {
        <div class="empty">
          <app-icon name="rack" />
          <h2>Keine Regalfotos</h2>
          <p>Fotografiere im Keller die Etiketten fachweise – auch ohne Internet.</p>
          <a class="btn btn-primary" routerLink="/shelf-capture">Regal fotografieren</a>
        </div>
      } @else {
        @if (openCount() > 0) {
          <div class="row bulk">
            <label class="check"><input type="checkbox" [checked]="allSelected()" (change)="toggleAll()" /> Alle offenen auswählen</label>
            <button type="button" class="btn btn-primary" [disabled]="busy() || selected().size === 0" (click)="research([...selected()])">
              Recherche starten ({{ selected().size }})
            </button>
          </div>
        }
        <ul class="list" aria-live="polite">
          @for (e of entries(); track e.key) {
            <li class="panel item">
              @if (e.kind === 'server' && e.photo.state === 'Open') {
                <input type="checkbox" class="pick" [checked]="selected().has(e.photo.id)" (change)="toggle(e.photo.id)"
                  [attr.aria-label]="'Auswählen: ' + where(e)" />
              } @else { <span class="pick" aria-hidden="true"></span> }
              @if (e.kind === 'local') {
                <img class="thumb" [src]="e.url" alt="Foto des Etiketts" />
              } @else {
                <img class="thumb" [appAuthImage]="e.photo.frontImageId" alt="Foto des Etiketts" />
              }
              <div class="info">
                <span class="name">
                  @if (e.kind === 'server' && e.photo.name) { {{ e.photo.name }}@if (e.photo.vintage !== null) { {{ ' ' + e.photo.vintage }} } }
                  @else { {{ where(e) }} }
                </span>
                <span class="muted small">
                  @if (e.kind === 'server' && e.photo.name) { {{ where(e) }} · }
                  {{ e.photo.bottleCount }} {{ e.photo.bottleCount === 1 ? 'Flasche' : 'Flaschen' }} · {{ when(e.photo.capturedAt) }}
                </span>
                <span class="status" [attr.data-state]="state(e)">
                  @if (e.kind === 'server' && e.photo.state === 'Researching') { <span class="spinner" aria-hidden="true"></span> }
                  {{ stateLabel(e) }}
                </span>
                @if (e.kind === 'local' && e.photo.lastError) { <span class="err small">{{ e.photo.lastError }}</span> }
                @if (e.kind === 'server' && e.photo.error) { <span class="err small">{{ e.photo.error }}</span> }
              </div>
              <div class="tools">
                @if (e.kind === 'local') {
                  <button type="button" class="btn btn-small" [disabled]="sync.uploading()" (click)="upload()">{{ sync.uploading() ? 'Lädt hoch …' : 'Jetzt hochladen' }}</button>
                  <button type="button" class="btn btn-small" [disabled]="busy()" (click)="discardLocal(e.photo)">Verwerfen</button>
                } @else {
                  @if (e.photo.state === 'Open') {
                    <button type="button" class="btn btn-small btn-primary" [disabled]="busy()" (click)="research([e.photo.id])">Recherche starten</button>
                    <button type="button" class="btn btn-small" [disabled]="busy()" (click)="assigning.set(e.photo)">Wein zuordnen</button>
                  }
                  @if (e.photo.state === 'Ready' || e.photo.state === 'Failed') {
                    <a class="btn btn-small btn-primary" [routerLink]="['/drafts', e.photo.draftId]">{{ e.photo.state === 'Ready' ? 'Prüfen' : 'Entwurf öffnen' }}</a>
                  }
                  <button type="button" class="btn btn-small" [disabled]="busy()" (click)="discard(e.photo)">Verwerfen</button>
                }
              </div>
            </li>
          }
        </ul>
      }
    </div>

    @if (assigning(); as photo) {
      <app-modal label="Wein zuordnen" (closed)="assigning.set(null)">
        <h2>Wein zuordnen</h2>
        <p class="muted">
          Welcher Wein liegt in {{ photo.rackName ?? 'dem Regal' }}, {{ describe(photo.slots) }}? Die
          {{ photo.bottleCount }} {{ photo.bottleCount === 1 ? 'Flasche wird' : 'Flaschen werden' }} hinzugefügt und eingelagert – ohne Recherche.
        </p>
        <app-catalog-search mode="pick" (picked)="assign(photo, $event)" />
      </app-modal>
    }
  `,
})
export class ShelfPhotos {
  private readonly api = inject(ApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly counts = inject(CaptureCountsService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  protected readonly sync = inject(ShelfSyncService);

  protected readonly server = signal<ShelfPhoto[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly offline = signal(false);
  protected readonly busy = signal(false);
  protected readonly selected = signal<ReadonlySet<string>>(new Set());
  protected readonly assigning = signal<ShelfPhoto | null>(null);
  protected readonly describe = describeSlots;
  protected readonly when = formatDateTime;

  private readonly urls = new Map<string, string>();
  private timer: ReturnType<typeof setTimeout> | null = null;

  protected readonly entries = computed<Entry[]>(() => {
    const local: Entry[] = this.sync.pending().map((photo) => ({ kind: 'local', key: 'l' + photo.clientId, photo, url: this.urlFor(photo) }));
    const uploaded = new Set(this.server().map((p) => p.clientId));
    const remote: Entry[] = this.server().map((photo) => ({ kind: 'server', key: 's' + photo.id, photo }));
    return [...local.filter((e) => !uploaded.has((e.photo as PendingShelfPhoto).clientId)), ...remote]
      .sort((a, b) => a.photo.capturedAt.localeCompare(b.photo.capturedAt));
  });
  private readonly openIds = computed(() => this.server().filter((p) => p.state === 'Open').map((p) => p.id));
  protected readonly openCount = computed(() => this.openIds().length);
  protected readonly allSelected = computed(() => this.openCount() > 0 && this.openIds().every((id) => this.selected().has(id)));

  constructor() {
    void this.load();
    // When an upload finished, the entry moves from the device to the server list.
    let seen = this.sync.uploaded().length;
    effect(() => {
      const now = this.sync.uploaded().length;
      if (now !== seen) void this.load();
      seen = now;
    });
    inject(DestroyRef).onDestroy(() => {
      this.stopTimer();
      for (const url of this.urls.values()) URL.revokeObjectURL(url);
    });
  }

  protected where(e: Entry): string {
    const rack = e.kind === 'local' ? e.photo.rackName : e.photo.rackName ?? 'Regal gelöscht';
    return `${rack}, ${describeSlots(e.photo.slots)}`;
  }

  protected state(e: Entry): string {
    return e.kind === 'local' ? 'Local' : e.photo.state;
  }

  protected stateLabel(e: Entry): string {
    if (e.kind === 'local') return this.sync.uploading() ? 'Wird hochgeladen …' : 'Noch nicht hochgeladen';
    return STATE_LABELS[e.photo.state];
  }

  protected async load(): Promise<void> {
    this.stopTimer();
    await this.sync.reload();
    try {
      const list = await this.api.listShelfPhotos();
      this.server.set(list);
      this.offline.set(false);
      this.error.set(null);
      const open = new Set(list.filter((p) => p.state === 'Open').map((p) => p.id));
      this.selected.update((s) => new Set([...s].filter((id) => open.has(id))));
      void this.counts.refresh();
      if (list.some((p) => p.state === 'Researching')) this.timer = setTimeout(() => void this.load(), REFRESH_MS);
    } catch (error) {
      if (isOffline(error)) this.offline.set(true);
      else this.error.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected toggle(id: string): void {
    this.selected.update((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  protected toggleAll(): void {
    this.selected.set(this.allSelected() ? new Set() : new Set(this.openIds()));
  }

  protected async research(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    this.busy.set(true);
    try {
      const result = await this.api.startShelfResearch(ids);
      if (result.started.length > 0)
        this.toast.info(result.started.length === 1 ? 'Recherche gestartet.' : `${result.started.length} Recherchen gestartet.`);
      if (result.message) this.toast.error(`${result.notStarted} nicht gestartet: ${result.message}`);
      this.selected.set(new Set());
      await this.load();
    } catch (error) {
      this.toast.error(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async assign(photo: ShelfPhoto, wine: CatalogWine): Promise<void> {
    this.busy.set(true);
    try {
      const result = await this.api.assignShelfPhoto(photo.id, wine.id);
      this.assigning.set(null);
      this.toast.info(result.notPlaced > 0
        ? `Zu „${result.wine.name}“ hinzugefügt. ${result.notPlaced} ${result.notPlaced === 1 ? 'Fach war' : 'Fächer waren'} inzwischen belegt – bitte selbst einlagern.`
        : `Zu „${result.wine.name}“ hinzugefügt und eingelagert.`);
      if (result.notPlaced > 0) await this.router.navigate(['/wines', result.wine.id]);
      else await this.load();
    } catch (error) {
      this.toast.error(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async discard(photo: ShelfPhoto): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Regalfoto verwerfen?',
      message: 'Das Regalfoto wird samt Fotos (und einem Entwurf daraus) gelöscht. Die Fächer gelten wieder als frei.',
      confirmLabel: 'Verwerfen',
      danger: true,
    });
    if (!ok) return;
    this.busy.set(true);
    try {
      await this.api.discardShelfPhoto(photo.id);
      this.toast.info('Regalfoto verworfen.');
      await this.load();
    } catch (error) {
      this.toast.error(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async discardLocal(photo: PendingShelfPhoto): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Aufnahme verwerfen?',
      message: 'Die Aufnahme wurde noch nicht hochgeladen und wird vom Gerät gelöscht.',
      confirmLabel: 'Verwerfen',
      danger: true,
    });
    if (!ok) return;
    await this.sync.discardLocal(photo.clientId);
    this.toast.info('Aufnahme verworfen.');
  }

  protected async upload(): Promise<void> {
    await this.sync.sync();
    await this.load();
    if (this.sync.pendingCount() > 0) this.toast.error('Noch nicht alles hochgeladen – es wird später erneut versucht.');
  }

  private urlFor(photo: PendingShelfPhoto): string {
    let url = this.urls.get(photo.clientId);
    if (!url) {
      url = URL.createObjectURL(photo.front);
      this.urls.set(photo.clientId, url);
    }
    return url;
  }

  private stopTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
}
