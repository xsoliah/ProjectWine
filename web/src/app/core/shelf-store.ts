import { Injectable, InjectionToken } from '@angular/core';
import { Rack, ShelfPhoto, ShelfSlot } from './models';

/** A quick capture kept on the device until the server confirmed the upload. */
export interface PendingShelfPhoto {
  clientId: string;
  rackId: string;
  rackName: string;
  slots: ShelfSlot[];
  bottleCount: number;
  capturedAt: string;
  barcode: string | null;
  front: Blob;
  back: Blob | null;
  attempts: number;
  lastError: string | null;
}

/** The racks with their occupancy and the server's open shelf photos, as last loaded online. */
export interface RackCache {
  savedAt: string;
  racks: Rack[];
  photos: ShelfPhoto[];
}

/** Device storage for the quick capture (IndexedDB in the browser and in the app's web view). */
export interface ShelfStore {
  listPending(): Promise<PendingShelfPhoto[]>;
  putPending(photo: PendingShelfPhoto): Promise<void>;
  deletePending(clientId: string): Promise<void>;
  getCache(): Promise<RackCache | null>;
  putCache(cache: RackCache | null): Promise<void>;
}

export const SHELF_STORE = new InjectionToken<ShelfStore>('ShelfStore', {
  providedIn: 'root',
  factory: () => (typeof indexedDB === 'undefined' ? new MemoryShelfStore() : new IdbShelfStore()),
});

const DB_NAME = 'weinkeller-offline';
const PENDING = 'pending';
const CACHE = 'cache';
const CACHE_KEY = 'racks';
const IDB_TIMEOUT_MS = 10_000;

@Injectable()
export class IdbShelfStore implements ShelfStore {
  private db: Promise<IDBDatabase> | null = null;

  constructor() {
    // Ask the browser not to evict the photos under storage pressure (best effort).
    void navigator.storage?.persist?.().catch(() => false);
  }

  private open(): Promise<IDBDatabase> {
    this.db ??= new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(PENDING)) db.createObjectStore(PENDING, { keyPath: 'clientId' });
        if (!db.objectStoreNames.contains(CACHE)) db.createObjectStore(CACHE);
      };
      request.onsuccess = () => {
        const db = request.result;
        // Mobile browsers close the connection while the page sleeps (standby): open a new one next time.
        db.onclose = () => this.forget(db);
        db.onversionchange = () => {
          db.close();
          this.forget(db);
        };
        resolve(db);
      };
      request.onerror = () => reject(request.error);
      // Safari sometimes never answers an open after standby: give up so the next attempt starts fresh.
      setTimeout(() => reject(new DOMException('Opening the device storage timed out', 'TimeoutError')), IDB_TIMEOUT_MS);
    });
    this.db.catch(() => (this.db = null));
    return this.db;
  }

  private forget(db: IDBDatabase): void {
    const current = this.db;
    void current?.then((open) => {
      if (open === db && this.db === current) this.db = null;
    });
  }

  /** Runs one request; when the stored connection is dead (after standby) it reopens once and tries again. */
  private async run<T>(store: string, mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest): Promise<T> {
    try {
      return await this.runOnce<T>(store, mode, action);
    } catch (error) {
      if (!isConnectionLost(error)) throw error;
      const db = await this.db?.catch(() => null);
      this.db = null;
      try {
        db?.close();
      } catch {
        /* already closed */
      }
      return this.runOnce<T>(store, mode, action);
    }
  }

  private async runOnce<T>(store: string, mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest): Promise<T> {
    const db = await this.open();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(store, mode); // throws InvalidStateError when the connection is closed
      const request = action(tx.objectStore(store));
      tx.oncomplete = () => resolve(request.result as T);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new DOMException('Transaction aborted', 'AbortError'));
      // A transaction on a connection Safari silently dropped can stay pending forever.
      setTimeout(() => reject(new DOMException('The database connection was lost (timeout)', 'TimeoutError')), IDB_TIMEOUT_MS);
    });
  }

  async listPending(): Promise<PendingShelfPhoto[]> {
    const rows = await this.run<StoredPending[]>(PENDING, 'readonly', (s) => s.getAll());
    // Captures saved before the switch to raw bytes still hold Blobs: copy them into bytes while they are
    // readable, so a later standby cannot take the images any more. Unreadable ones stay untouched.
    await Promise.all(rows.filter(holdsBlob).map((row) => this.migrate(row)));
    return rows.map(fromStored);
  }

  private async migrate(row: StoredPending): Promise<void> {
    try {
      const stored = await toStored(fromStored(row));
      if (holdsBlob(stored)) return; // not readable (yet): keep the original, try again next time
      // Only replace the entry if it still exists (it may have been uploaded and removed meanwhile).
      await this.run(PENDING, 'readwrite', (s) => {
        const cursor = s.openCursor(row.clientId);
        cursor.onsuccess = () => cursor.result?.update(stored);
        return cursor;
      });
    } catch {
      /* best effort: the entry stays as it was */
    }
  }

  async putPending(photo: PendingShelfPhoto): Promise<void> {
    const stored = await toStored(photo); // read the images first: a transaction must not wait on anything
    await this.run(PENDING, 'readwrite', (s) => s.put(stored));
  }

  async deletePending(clientId: string): Promise<void> {
    await this.run(PENDING, 'readwrite', (s) => s.delete(clientId));
  }

  async getCache(): Promise<RackCache | null> {
    return (await this.run<RackCache | undefined>(CACHE, 'readonly', (s) => s.get(CACHE_KEY))) ?? null;
  }

  async putCache(cache: RackCache | null): Promise<void> {
    await this.run(CACHE, 'readwrite', (s) => (cache ? s.put(cache, CACHE_KEY) : s.delete(CACHE_KEY)));
  }
}

/** An image as raw bytes: Safari can lose the file behind a Blob kept in IndexedDB once the page slept. */
interface StoredImage {
  bytes: ArrayBuffer;
  type: string;
}

/** As kept in IndexedDB; older entries still hold Blobs. */
type StoredPending = Omit<PendingShelfPhoto, 'front' | 'back'> & {
  front: StoredImage | Blob;
  back: StoredImage | Blob | null;
};

/** Reads a Blob; a Blob whose file Safari lost may never answer, so this gives up after a while. */
export function readBytes(blob: Blob, ms = IDB_TIMEOUT_MS): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new DOMException('Reading the image timed out', 'TimeoutError')), ms);
    blob.arrayBuffer().then(
      (bytes) => {
        clearTimeout(timer);
        resolve(bytes);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function toImage(blob: Blob): Promise<StoredImage | Blob> {
  try {
    return { bytes: await readBytes(blob), type: blob.type || 'image/jpeg' };
  } catch {
    return blob; // already unreadable: keep the entry (and its error) instead of failing the save
  }
}

function holdsBlob(row: StoredPending): boolean {
  return row.front instanceof Blob || row.back instanceof Blob;
}

function fromImage(image: StoredImage | Blob): Blob {
  return image instanceof Blob ? image : new Blob([image.bytes], { type: image.type });
}

async function toStored(photo: PendingShelfPhoto): Promise<StoredPending> {
  return { ...photo, front: await toImage(photo.front), back: photo.back ? await toImage(photo.back) : null };
}

function fromStored(row: StoredPending): PendingShelfPhoto {
  return { ...row, front: fromImage(row.front), back: row.back ? fromImage(row.back) : null };
}

/** The browser closed the connection (e.g. during standby): it has to be opened again. */
function isConnectionLost(error: unknown): boolean {
  if (!(error instanceof DOMException)) return false;
  return error.name === 'InvalidStateError' || error.name === 'UnknownError' || error.name === 'TimeoutError' || /connection|closing|lost/i.test(error.message);
}

/** Fallback without IndexedDB (and for tests): lost when the page is closed. */
export class MemoryShelfStore implements ShelfStore {
  readonly pending = new Map<string, PendingShelfPhoto>();
  cache: RackCache | null = null;

  async listPending(): Promise<PendingShelfPhoto[]> {
    return [...this.pending.values()];
  }

  async putPending(photo: PendingShelfPhoto): Promise<void> {
    this.pending.set(photo.clientId, { ...photo });
  }

  async deletePending(clientId: string): Promise<void> {
    this.pending.delete(clientId);
  }

  async getCache(): Promise<RackCache | null> {
    return this.cache;
  }

  async putCache(cache: RackCache | null): Promise<void> {
    this.cache = cache;
  }
}
