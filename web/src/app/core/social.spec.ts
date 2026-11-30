import { describe, expect, it } from 'vitest';
import {
  FeedItem,
  FeedPage,
  FriendRack,
  appendPage,
  cursorParams,
  feedWineTitle,
  relationText,
  relativeTime,
  showsLabel,
  showsQuantity,
  toRack,
} from './social';

const NOW = new Date('2026-11-30T12:00:00Z');

function item(over: Partial<FeedItem> = {}): FeedItem {
  return {
    id: 'e1', userId: 'u1', displayName: 'Anna', kind: 'Stored', quantity: 2, rating: null, wineName: 'Barolo',
    producer: null, vintage: 2016, wineType: 'Red', origin: null, hasLabel: true, createdAt: NOW.toISOString(), ...over,
  };
}

describe('relativeTime', () => {
  const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();
  const minute = 60_000, hour = 60 * minute, day = 24 * hour;

  it('says "gerade eben" for fresh activities', () => expect(relativeTime(ago(10_000), NOW)).toBe('gerade eben'));
  it('counts minutes', () => {
    expect(relativeTime(ago(minute), NOW)).toBe('vor 1 Minute');
    expect(relativeTime(ago(5 * minute), NOW)).toBe('vor 5 Minuten');
  });
  it('counts hours ("vor 2 Stunden")', () => {
    expect(relativeTime(ago(hour), NOW)).toBe('vor 1 Stunde');
    expect(relativeTime(ago(2 * hour), NOW)).toBe('vor 2 Stunden');
  });
  it('names yesterday and counts days', () => {
    expect(relativeTime(ago(day), NOW)).toBe('gestern');
    expect(relativeTime(ago(3 * day), NOW)).toBe('vor 3 Tagen');
  });
  it('counts weeks, months and years', () => {
    expect(relativeTime(ago(14 * day), NOW)).toBe('vor 2 Wochen');
    expect(relativeTime(ago(90 * day), NOW)).toBe('vor 3 Monaten');
    expect(relativeTime(ago(800 * day), NOW)).toBe('vor 2 Jahren');
  });
});

describe('feed paging', () => {
  it('sends no parameters for the first page', () => expect(cursorParams(null)).toEqual({}));

  it('sends time and id of the last entry for the next page', () => {
    expect(cursorParams({ before: '2026-11-30T10:00:00Z', beforeId: 'abc' })).toEqual({
      before: '2026-11-30T10:00:00Z',
      beforeId: 'abc',
    });
  });

  it('appends a page without repeating entries', () => {
    const page: FeedPage = { items: [item({ id: 'e2' }), item({ id: 'e3' })], nextCursor: null };
    const merged = appendPage([item({ id: 'e1' }), item({ id: 'e2' })], page);
    expect(merged.map((i) => i.id)).toEqual(['e1', 'e2', 'e3']);
  });
});

describe('feed entries', () => {
  it('shows bottles and label for stored wine, neither for tastings', () => {
    expect(showsQuantity('Stored')).toBe(true);
    expect(showsQuantity('Tasted')).toBe(false);
    expect(showsLabel(item())).toBe(true);
    expect(showsLabel(item({ kind: 'Tasted' }))).toBe(false);
    expect(showsLabel(item({ hasLabel: false }))).toBe(false);
  });

  it('adds the vintage to the title', () => {
    expect(feedWineTitle(item())).toBe('Barolo 2016');
    expect(feedWineTitle(item({ vintage: null }))).toBe('Barolo');
  });
});

describe('relation text', () => {
  it('uses the words of the spec', () => {
    expect(relationText('None')).toBe('keine Beziehung');
    expect(relationText('RequestSent')).toBe('Anfrage gesendet');
    expect(relationText('RequestReceived')).toBe('Anfrage erhalten');
    expect(relationText('Friends')).toBe('befreundet');
  });
});

describe('toRack', () => {
  const rack: FriendRack = {
    id: 'r1', name: 'Links', height: 2, width: 3, occupied: 1, free: 5,
    slots: [{ row: 1, column: 2, wine: { id: 'w1', name: 'Sassicaia', producer: null, vintage: 2021, type: 'Red', hasLabel: true, bottleSizeMl: 750, bottleForm: null } }],
  };

  it('maps the slots and addresses labels through the friend', () => {
    const mapped = toRack('u 1', rack);
    expect(mapped.capacity).toBe(6);
    expect(mapped.slots[0].wine.labelImageId).toBe('/api/friends/u%201/wines/w1/images/label');
    expect(mapped.slots[0].id).toBe('r1:1:2');
  });

  it('leaves out the label path for wines without a label', () => {
    const mapped = toRack('u1', { ...rack, slots: [{ ...rack.slots[0], wine: { ...rack.slots[0].wine, hasLabel: false } }] });
    expect(mapped.slots[0].wine.labelImageId).toBeNull();
  });
});
