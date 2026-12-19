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
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    this.db.catch(() => (this.db = null));
    return this.db;
  }

  private async run<T>(store: string, mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest): Promise<T> {
    const db = await this.open();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const request = action(tx.objectStore(store));
      tx.oncomplete = () => resolve(request.result as T);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  listPending(): Promise<PendingShelfPhoto[]> {
    return this.run<PendingShelfPhoto[]>(PENDING, 'readonly', (s) => s.getAll());
  }

  async putPending(photo: PendingShelfPhoto): Promise<void> {
    await this.run(PENDING, 'readwrite', (s) => s.put(photo));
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
