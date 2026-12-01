import { describe, expect, it } from 'vitest';
import { Wine, WineType } from '../../core/models';
import { cellarStats } from './cellar.stats';

interface Opts {
  name?: string;
  type?: WineType;
  country?: string | null;
  region?: string | null;
  quantity: number;
  price?: number | null;
  racks?: Record<string, number>;
  drinkFrom?: number | null;
  drinkUntil?: number | null;
}

function wine(o: Opts): Wine {
  const slots = Object.entries(o.racks ?? {}).flatMap(([rack, n]) =>
    Array.from({ length: n }, (_, i) => ({ slotId: `${rack}${i}`, rackId: rack, rackName: rack, row: 1, column: i + 1 })),
  );
  return {
    id: o.name ?? 'w',
    name: o.name ?? 'Wein',
    type: o.type ?? 'Red',
    country: o.country ? { id: o.country, name: o.country } : null,
    region: o.region ? { id: o.region, name: o.region } : null,
    grapes: [],
    quantity: o.quantity,
    slots,
    unplacedCount: o.quantity - slots.length,
    purchasePrice: o.price ?? null,
    drinkFrom: o.drinkFrom ?? null,
    drinkUntil: o.drinkUntil ?? null,
  } as unknown as Wine;
}

describe('cellarStats Regale', () => {
  it('fasst Weinarten, Regionen und Wert je Regal zusammen', () => {
    const s = cellarStats(
      [
        wine({ name: 'a', quantity: 3, price: 20, region: 'Toskana', racks: { links: 3 } }),
        wine({ name: 'b', quantity: 1, price: 30, type: 'White', region: 'Wachau', racks: { links: 1 } }),
      ],
      2026,
    );
    expect(s.racks).toHaveLength(1);
    const card = s.racks[0];
    expect(card.name).toBe('links');
    expect(card.bottles).toBe(4);
    expect(card.value).toBe(90);
    expect(card.types).toEqual([
      { label: 'Rotwein', bottles: 3 },
      { label: 'Weißwein', bottles: 1 },
    ]);
    expect(card.regions).toEqual([
      { label: 'Toskana', bottles: 3 },
      { label: 'Wachau', bottles: 1 },
    ]);
    expect(card.filter).toEqual([['rack', 'contains', 'links']]);
  });

  it('verteilt einen Wein auf zwei Regale und behält die Gesamtzahl', () => {
    const s = cellarStats([wine({ quantity: 4, racks: { A: 3, B: 1 } })], 2026);
    expect(s.racks.map((r) => [r.name, r.bottles])).toEqual([
      ['A', 3],
      ['B', 1],
    ]);
  });

  it('sammelt Flaschen ohne Fach zuletzt', () => {
    const s = cellarStats([wine({ quantity: 5, racks: { A: 3 } })], 2026);
    expect(s.racks.map((r) => [r.name, r.bottles])).toEqual([
      ['A', 3],
      ['Ohne Fach', 2],
    ]);
  });

  it('ordnet Flaschen ohne Region unter „Ohne Region“ und begrenzt die Regionen', () => {
    const wines = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'].map((r) => wine({ name: r, quantity: 1, region: r, racks: { A: 1 } }));
    wines.push(wine({ name: 'x', quantity: 1, racks: { A: 1 } }));
    const card = cellarStats(wines, 2026).racks[0];
    expect(card.regions).toHaveLength(5);
    expect(card.regionsMore).toBe(2);
    expect(card.bottles).toBe(7);
  });
});

describe('cellarStats Trinkfenster', () => {
  it('zählt ein Cuvée nur einmal, auch mit mehreren Rebsorten', () => {
    const cuvee = { ...wine({ quantity: 6, country: 'Italien' }), grapes: [{ name: 'Merlot' }, { name: 'Cabernet' }], isCuvee: true } as unknown as Wine;
    expect(cellarStats([cuvee], 2026).byWindow[0].bottles).toBe(6);
  });

  it('teilt nach Trinkfenster mit Anteil und Filter', () => {
    const s = cellarStats(
      [wine({ quantity: 4, drinkFrom: 2020, drinkUntil: 2030 }), wine({ quantity: 6, drinkFrom: 2030, drinkUntil: 2035 })],
      2026,
    );
    expect(s.byWindow.map((r) => [r.label, r.bottles, r.share])).toEqual([
      ['Noch warten', 6, 60],
      ['Trinkreif', 4, 40],
    ]);
    expect(s.byWindow[1].filter).toEqual([['window', '=', 'Trinkreif']]);
  });

  it('ordnet Weine ohne Trinkfenster unter „Ohne Angabe“', () => {
    const s = cellarStats([wine({ quantity: 2, drinkFrom: 2020, drinkUntil: 2030 }), wine({ quantity: 1 })], 2026);
    expect(s.byWindow.map((r) => [r.label, r.bottles])).toEqual([
      ['Trinkreif', 2],
      ['Ohne Angabe', 1],
    ]);
  });
});
