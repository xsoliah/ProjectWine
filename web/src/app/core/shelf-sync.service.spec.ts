import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ApiService } from './api.service';
import { CaptureCountsService } from './capture-counts.service';
import { Rack, ShelfPhoto } from './models';
import { slotKey } from './shelf-slots';
import { MemoryShelfStore, SHELF_STORE } from './shelf-store';
import { ShelfSyncService, isOffline, occupancyOf } from './shelf-sync.service';

const offline = () => new HttpErrorResponse({ status: 0 });
const rejected = () => new HttpErrorResponse({ status: 400, error: { detail: 'Fach außerhalb' } });

function setup(upload: (u: { clientId: string }) => Promise<unknown>) {
  const store = new MemoryShelfStore();
  const uploads: string[] = [];
  TestBed.configureTestingModule({
    providers: [
      { provide: SHELF_STORE, useValue: store },
      { provide: CaptureCountsService, useValue: { refresh: async () => undefined } },
      {
        provide: ApiService,
        useValue: {
          uploadShelfPhoto: (u: { clientId: string }) => {
            uploads.push(u.clientId);
            return upload(u);
          },
        },
      },
    ],
  });
  return { sync: TestBed.inject(ShelfSyncService), store, uploads };
}

const photo = { rack: { id: 'r1', name: 'Keller links' }, slots: [{ row: 1, column: 1 }], bottleCount: 1, barcode: null, front: new Blob(['x']), back: null };

describe('ShelfSyncService', () => {
  it('keeps a capture on the device while offline', async () => {
    const { sync, store } = setup(() => Promise.reject(offline()));
    await sync.add(photo);
    await sync.sync();
    expect(store.pending.size).toBe(1);
    expect(sync.online()).toBe(false);
    expect([...store.pending.values()][0].lastError).toBe('Keine Verbindung');
  });

  it('removes a capture only after the server confirmed it', async () => {
    const { sync, store, uploads } = setup(async () => ({}));
    await sync.add(photo);
    await sync.sync();
    expect(uploads.length).toBeGreaterThan(0);
    expect(store.pending.size).toBe(0);
    expect(sync.pendingCount()).toBe(0);
  });

  it('keeps the slots of an uploaded capture marked as photographed', async () => {
    const { sync, store } = setup(async () => ({ id: 's1', rackId: 'r1', slots: [{ row: 1, column: 1 }] }));
    store.cache = { savedAt: '', racks: [], photos: [] };
    await sync.add(photo);
    await sync.sync();
    expect(sync.uploaded().map((p) => p.id)).toEqual(['s1']);
    expect(store.cache.photos.map((p) => p.id)).toEqual(['s1']);
  });

  it('sends the same client id again after a failed attempt (no duplicate on the server)', async () => {
    let fail = true;
    const { sync, uploads } = setup(() => (fail ? Promise.reject(offline()) : Promise.resolve({})));
    await sync.add(photo);
    await sync.sync();
    fail = false;
    await sync.sync();
    expect(new Set(uploads).size).toBe(1);
    expect(sync.pendingCount()).toBe(0);
  });

  it('goes on with the next capture when the server rejects one', async () => {
    const { sync, store } = setup((u) => (u.clientId === first ? Promise.reject(rejected()) : Promise.resolve({})));
    let first = '';
    first = (await sync.add(photo)).clientId;
    await sync.add(photo);
    await sync.sync();
    expect([...store.pending.keys()]).toEqual([first]);
  });
});

describe('occupancyOf', () => {
  it('combines occupied slots with server and device photos of the same rack', () => {
    const rack = { id: 'r1', slots: [{ row: 1, column: 1 }] } as unknown as Rack;
    const server = [{ rackId: 'r1', slots: [{ row: 1, column: 2 }] }, { rackId: 'r2', slots: [{ row: 1, column: 3 }] }] as ShelfPhoto[];
    const local = [{ rackId: 'r1', slots: [{ row: 2, column: 1 }] }] as never[];
    const o = occupancyOf(rack, server, local);
    expect([...o.occupied]).toEqual([slotKey(1, 1)]);
    expect([...o.photos].sort()).toEqual([slotKey(1, 2), slotKey(2, 1)]);
  });
});

describe('isOffline', () => {
  it('treats status 0 and gateway errors as no connection', () => {
    expect(isOffline(offline())).toBe(true);
    expect(isOffline(new HttpErrorResponse({ status: 503 }))).toBe(true);
    expect(isOffline(rejected())).toBe(false);
  });
});
