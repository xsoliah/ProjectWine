import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { CaptureCountsService } from './capture-counts.service';
import { errorMessage } from './errors';
import { Rack, ShelfPhoto, ShelfSlot } from './models';
import { RackOccupancy, retryDelayMs, slotKey } from './shelf-slots';
import { TimeoutError } from 'rxjs';
import { PendingShelfPhoto, RackCache, SHELF_STORE, readBytes } from './shelf-store';

/** A new quick capture as the capture page hands it over. */
export interface NewShelfPhoto {
  rack: Pick<Rack, 'id' | 'name'>;
  slots: ShelfSlot[];
  bottleCount: number;
  barcode: string | null;
  front: Blob;
  back: Blob | null;
}

/**
 * Quick captures on the device and their upload: saved locally first (works offline), uploaded one after the
 * other as soon as there is a connection, removed locally only after the server confirmed them.
 */
@Injectable({ providedIn: 'root' })
export class ShelfSyncService {
  private readonly api = inject(ApiService);
  private readonly store = inject(SHELF_STORE);
  private readonly counts = inject(CaptureCountsService, { optional: true });

  /** Captures not uploaded yet, oldest first. */
  readonly pending = signal<PendingShelfPhoto[]>([]);
  readonly uploading = signal(false);
  readonly online = signal(typeof navigator === 'undefined' ? true : navigator.onLine);
  readonly pendingCount = computed(() => this.pending().length);

  private started = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private running: Promise<void> | null = null;

  /** Loads the local captures and uploads them whenever the device is online (call once at app start). */
  async start(): Promise<void> {
    if (this.started) return;
    this.started = true;
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.online.set(true);
        void this.sync();
      });
      window.addEventListener('offline', () => this.online.set(false));
      // Back from standby or another app: the 'online' event does not fire then, so try again here.
      const resume = () => {
        if (document.visibilityState !== 'visible') return;
        this.online.set(navigator.onLine);
        void this.sync();
      };
      document.addEventListener('visibilitychange', resume);
      window.addEventListener('pageshow', resume);
    }
    await this.reload();
    void this.sync();
  }

  async reload(): Promise<void> {
    const list = await this.store.listPending().catch(() => []);
    this.pending.set(list.sort((a, b) => a.capturedAt.localeCompare(b.capturedAt)));
  }

  /** Saves a capture on the device and tries to upload it right away (nothing is lost when that fails). */
  async add(photo: NewShelfPhoto): Promise<PendingShelfPhoto> {
    const entry: PendingShelfPhoto = {
      clientId: crypto.randomUUID(),
      rackId: photo.rack.id,
      rackName: photo.rack.name,
      slots: photo.slots,
      bottleCount: photo.bottleCount,
      capturedAt: new Date().toISOString(),
      barcode: photo.barcode,
      front: photo.front,
      back: photo.back,
      attempts: 0,
      lastError: null,
    };
    await this.store.putPending(entry);
    await this.reload();
    void this.sync();
    return entry;
  }

  /** Removes a capture that was never uploaded. */
  async discardLocal(clientId: string): Promise<void> {
    await this.store.deletePending(clientId);
    await this.reload();
  }

  /** Uploads all pending captures one after the other; concurrent calls share one run. */
  sync(): Promise<void> {
    this.running ??= this.doSync().finally(() => (this.running = null));
    return this.running;
  }

  private async doSync(): Promise<void> {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    await this.reload();
    if (this.pending().length === 0) return;
    this.uploading.set(true);
    let failed: PendingShelfPhoto | null = null;
    // Captures saved while this run is going are picked up too (each one at most once per run).
    const attempted = new Set<string>();
    try {
      for (;;) {
        await this.reload();
        const next = this.pending().filter((p) => !attempted.has(p.clientId));
        if (next.length === 0 || (failed && !this.online())) break;
        for (const entry of next) {
          attempted.add(entry.clientId);
          try {
            await readable(entry);
            const saved = await this.api.uploadShelfPhoto(entry);
            await this.store.deletePending(entry.clientId); // only after the server confirmed it
            await this.remember(saved);
            this.online.set(true);
          } catch (error) {
            const updated = { ...entry, attempts: entry.attempts + 1, lastError: uploadError(error) };
            await this.store.putPending(updated);
            if (isOffline(error)) {
              this.online.set(false);
              failed = updated;
              break; // no connection: the others would fail as well
            }
            failed ??= updated; // rejected by the server: keep it visible, go on with the next
          }
        }
      }
    } finally {
      this.uploading.set(false);
      await this.reload();
      void this.counts?.refresh();
    }
    if (failed) this.retryTimer = setTimeout(() => void this.sync(), retryDelayMs(failed.attempts));
  }

  /** Shelf photos uploaded since the rack data was loaded (their slots still count as photographed). */
  readonly uploaded = signal<ShelfPhoto[]>([]);

  private async remember(photo: ShelfPhoto | null | undefined): Promise<void> {
    if (!photo?.id) return;
    this.uploaded.update((list) => [...list.filter((p) => p.id !== photo.id), photo]);
    const cache = await this.store.getCache().catch(() => null);
    if (cache && !cache.photos.some((p) => p.id === photo.id))
      await this.store.putCache({ ...cache, photos: [...cache.photos, photo] }).catch(() => undefined);
  }

  // ----- rack cache for the offline slot choice -----

  /** Loads racks, occupancy and the server's shelf photos and keeps them on the device. */
  async refreshCache(): Promise<RackCache> {
    const summaries = await this.api.listRacks();
    const [racks, photos] = await Promise.all([
      Promise.all(summaries.map((r) => this.api.getRack(r.id))),
      this.api.listShelfPhotos(),
    ]);
    const cache: RackCache = { savedAt: new Date().toISOString(), racks, photos };
    await this.store.putCache(cache).catch(() => undefined);
    this.online.set(true);
    return cache;
  }

  /** The current data when online, otherwise the last stored state (null when there never was one). */
  async racks(): Promise<{ cache: RackCache | null; fresh: boolean }> {
    try {
      return { cache: await this.refreshCache(), fresh: true };
    } catch (error) {
      if (!isOffline(error)) throw error;
      this.online.set(false);
      return { cache: await this.store.getCache().catch(() => null), fresh: false };
    }
  }

  clearCache(): Promise<void> {
    return this.store.putCache(null);
  }
}

/** Occupied slots and slots with an open shelf photo (server and device) of one rack. */
export function occupancyOf(rack: Rack, serverPhotos: readonly ShelfPhoto[], local: readonly PendingShelfPhoto[]): RackOccupancy {
  const photos = new Set<string>();
  for (const p of serverPhotos) if (p.rackId === rack.id) p.slots.forEach((s) => photos.add(slotKey(s.row, s.column)));
  for (const p of local) if (p.rackId === rack.id) p.slots.forEach((s) => photos.add(slotKey(s.row, s.column)));
  return { occupied: new Set(rack.slots.map((s) => slotKey(s.row, s.column))), photos };
}

/** No connection (or the server is unreachable): status 0 or a gateway error. */
export function isOffline(error: unknown): boolean {
  if (error instanceof TimeoutError) return true; // the request never came back
  return error instanceof HttpErrorResponse && (error.status === 0 || error.status === 502 || error.status === 503 || error.status === 504);
}

/** Thrown when the images of a capture can no longer be read from the device storage. */
class UnreadablePhotoError extends Error {}

/** Reads the images once, so a lost file shows as such and not as a missing connection. */
async function readable(entry: PendingShelfPhoto): Promise<void> {
  try {
    await readBytes(entry.front.slice(0, 1));
    if (entry.back) await readBytes(entry.back.slice(0, 1));
  } catch {
    throw new UnreadablePhotoError();
  }
}

function uploadError(error: unknown): string {
  if (isOffline(error)) return 'Keine Verbindung';
  if (error instanceof UnreadablePhotoError) return 'Foto auf dem Gerät gerade nicht lesbar – bleibt gespeichert; nach dem Neuladen der Seite wird es erneut versucht.';
  if (error instanceof HttpErrorResponse) return errorMessage(error);
  const detail = error instanceof Error && error.message ? ` (${error.message})` : '';
  return `Speichern auf dem Gerät fehlgeschlagen${detail} – Seite neu laden hilft meist.`;
}
