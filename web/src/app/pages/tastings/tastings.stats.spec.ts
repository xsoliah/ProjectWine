import { describe, expect, it } from 'vitest';
import { Tasting } from '../../core/models';
import { tastingStats } from './tastings.stats';

const tasting = (o: Partial<Tasting> = {}): Tasting => ({
  id: 't',
  producer: null,
  name: 'Wein',
  vintage: null,
  alcoholPercent: null,
  type: null,
  grapes: [],
  rating: null,
  note: null,
  tastedAt: new Date(2026, 2, 1, 19, 30).toISOString(),
  createdAt: new Date(2026, 2, 1, 19, 30).toISOString(),
  ...o,
});

describe('tastingStats', () => {
  it('teilt nach Herkunft: Verkostung vor Kellerflaschen, mit Filter auf die Herkunft', () => {
    const s = tastingStats([tasting(), tasting(), tasting({ source: 'Cellar', archiveEntryId: 't' })]);
    expect(s.bySource.map((r) => [r.label, r.bottles, r.share])).toEqual([
      ['Verkostung', 2, 67],
      ['Aus dem Keller', 1, 33],
    ]);
    expect(s.bySource[1].filter).toEqual([['source', '=', 'Aus dem Keller']]);
  });

  it('zählt Kellerflaschen in Kennzahlen mit', () => {
    const s = tastingStats([tasting({ rating: 4 }), tasting({ source: 'Cellar', rating: 6 })]);
    expect(s.tiles[0].text).toBe('2');
  });

  it('zählt Verkostungen und mittelt Bewertung und Alkohol ohne fehlende Werte', () => {
    const s = tastingStats([
      tasting({ rating: 4, alcoholPercent: 12 }),
      tasting({ rating: 5, alcoholPercent: 13 }),
      tasting(),
    ]);
    expect(s.tiles.map((t) => t.text)).toEqual(['3', '4,5', '12,5']);
  });

  it('zeigt Striche ohne Einträge', () => {
    expect(tastingStats([]).tiles.map((t) => t.text)).toEqual(['–', '–', '–']);
  });

  it('teilt nach Jahr absteigend mit Anteil und Zeitraum-Filter', () => {
    const s = tastingStats([
      tasting({ tastedAt: new Date(2026, 0, 10, 20, 0).toISOString() }),
      tasting({ tastedAt: new Date(2026, 5, 10, 20, 0).toISOString() }),
      tasting({ tastedAt: new Date(2025, 5, 1, 20, 0).toISOString() }),
    ]);
    expect(s.byYear.map((r) => [r.label, r.bottles, r.share])).toEqual([
      ['2026', 2, 67],
      ['2025', 1, 33],
    ]);
    const range = s.byYear[1].filter as unknown[];
    expect((range[0] as unknown[])[2]).toEqual(new Date(2025, 0, 1));
    expect((range[2] as unknown[])[2]).toEqual(new Date(2025, 11, 31));
  });

  it('zählt das Jahr nach lokaler Zeit (Silvester spät abends)', () => {
    const s = tastingStats([tasting({ tastedAt: new Date(2025, 11, 31, 23, 30).toISOString() })]);
    expect(s.byYear.map((r) => r.label)).toEqual(['2025']);
  });

  it('teilt nach Weinart mit „Ohne Angabe“ zuletzt', () => {
    const s = tastingStats([tasting(), tasting({ type: 'White' }), tasting({ type: 'White' }), tasting({ type: 'Red' })]);
    expect(s.byType.map((r) => [r.label, r.bottles])).toEqual([
      ['Weißwein', 2],
      ['Rotwein', 1],
      ['Ohne Angabe', 1],
    ]);
    expect(s.byType[0].filter).toEqual([['type', '=', 'Weißwein']]);
    expect(s.byType[2].filter).toEqual([['type', '=', null]]);
  });

  it('zählt eine Cuvée bei jeder Rebsorte', () => {
    const s = tastingStats([
      tasting({ grapes: [{ id: 'a', name: 'Merlot', percent: 70 }, { id: 'b', name: 'Cabernet Franc', percent: null }] }),
      tasting({ grapes: [{ id: 'a', name: 'Merlot', percent: null }] }),
      tasting(),
    ]);
    expect(s.byGrape.map((r) => [r.label, r.bottles, r.share])).toEqual([
      ['Merlot', 2, 67],
      ['Cabernet Franc', 1, 33],
      ['Ohne Angabe', 1, 33],
    ]);
    expect(s.byGrape[0].filter).toEqual([['grape', 'contains', 'Merlot']]);
  });

  it('teilt nach Bewertung inklusive Top und Hammer', () => {
    const s = tastingStats([tasting({ rating: 7 }), tasting({ rating: 7 }), tasting({ rating: 4 }), tasting()]);
    expect(s.byRating.map((r) => [r.label, r.bottles])).toEqual([
      ['Hammer', 2],
      ['4', 1],
      ['Ohne Bewertung', 1],
    ]);
    expect(s.byRating.at(-1)?.filter).toEqual([['rating', '=', null]]);
  });
});
