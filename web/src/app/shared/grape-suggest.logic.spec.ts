import { STANDARD_GRAPES } from '../core/grape-names';
import { GrapeVariety } from '../core/models';
import { editDistance, grapeScore, suggestGrapes } from './grape-picker.logic';

const own: GrapeVariety[] = [
  { id: 'gv', name: 'Grüner Veltliner', wineCount: 3 },
  { id: 'bf', name: 'Blaufränkisch', wineCount: 2 },
  { id: 'zw', name: 'Zweigelt', wineCount: 1 },
];

const names = (text: string, entries: { name: string; percent: number | null }[] = []) =>
  suggestGrapes(text, own, entries, STANDARD_GRAPES).map((s) => s.name);

describe('typo-tolerant grape suggestions', () => {
  it('finds own varieties despite typos, missing accents and case', () => {
    expect(names('gruner vetliner')[0]).toBe('Grüner Veltliner');
    expect(names('GRUNER')[0]).toBe('Grüner Veltliner');
    expect(names('blaufrankisch')[0]).toBe('Blaufränkisch');
    expect(names('zweigelt')[0]).toBe('Zweigelt');
    expect(names('zwiegelt')[0]).toBe('Zweigelt');
  });

  it('matches word beginnings and any word order', () => {
    expect(names('veltl')[0]).toBe('Grüner Veltliner');
    expect(names('veltliner grüner')[0]).toBe('Grüner Veltliner');
  });

  it('marks own varieties as known and common ones as new', () => {
    const result = suggestGrapes('merlt', own, [], STANDARD_GRAPES);
    expect(result[0]).toEqual({ name: 'Merlot', known: false });
    expect(suggestGrapes('zweig', own, [], STANDARD_GRAPES)[0]).toEqual({ name: 'Zweigelt', known: true });
  });

  it('lists own varieties before common ones on equal score', () => {
    const result = suggestGrapes('Riesling', [{ id: 'r', name: 'Riesling', wineCount: 1 }], [], STANDARD_GRAPES);
    expect(result[0]).toEqual({ name: 'Riesling', known: true });
    expect(result.filter((s) => s.name === 'Riesling')).toHaveLength(1);
  });

  it('leaves out varieties that are already in the wine', () => {
    expect(names('zweigelt', [{ name: 'Zweigelt', percent: null }])).not.toContain('Zweigelt');
  });

  it('offers nothing for very short or unrelated text', () => {
    expect(names('z')).toEqual([]);
    expect(names('xyzqw')).toEqual([]);
  });

  it('works without the common list (only own varieties)', () => {
    expect(suggestGrapes('merlot', own, [])).toEqual([]);
    expect(suggestGrapes('zwigelt', own, [])[0].name).toBe('Zweigelt');
  });

  it('scores and measures edit distance', () => {
    expect(grapeScore('zweigelt', 'Zweigelt')).toBe(1);
    expect(grapeScore('zweig', 'Zweigelt')).toBeGreaterThanOrEqual(0.9);
    expect(editDistance('merlt', 'merlot', 2)).toBe(1);
    expect(editDistance('abcdef', 'uvwxyz', 2)).toBe(3);
  });
});
