import { describe, expect, it } from 'vitest';
import { compileFilter } from './filter-eval';

const rows = [
  { id: 1, type: 'Rot', country: 'Italien', vintage: 2016, bought: new Date(2026, 2, 10), grape: 'Sangiovese, Merlot' },
  { id: 2, type: 'Rot', country: 'Spanien', vintage: 2019, bought: new Date(2026, 3, 1), grape: 'Merlot' },
  { id: 3, type: 'Weiß', country: 'Italien', vintage: 2021, bought: null, grape: null },
  { id: 4, type: 'Rosé', country: null, vintage: null, bought: new Date(2025, 11, 31), grape: '' },
];

const run = (expr: unknown) => {
  const p = compileFilter(expr);
  return p ? rows.filter((r) => p(r)).map((r) => r.id) : rows.map((r) => r.id);
};

describe('compileFilter', () => {
  it('ohne Ausdruck oder nur leere Bedingungen gibt es keine Einschränkung', () => {
    expect(compileFilter(null)).toBeNull();
    expect(compileFilter([])).toBeNull();
    expect(run(['vintage', 'between', [null, null]])).toEqual([1, 2, 3, 4]);
    expect(run(['country', 'anyof', []])).toEqual([1, 2, 3, 4]);
  });

  it('vergleicht Gleichheit case-sensitiv und mit leeren Werten', () => {
    expect(run(['type', '=', 'Rot'])).toEqual([1, 2]);
    expect(run(['type', '=', 'rot'])).toEqual([]);
    expect(run(['country', '=', null])).toEqual([4]);
    expect(run(['country', '<>', 'Italien'])).toEqual([2, 4]);
  });

  it('vergleicht Zahlen und Daten nur bei vorhandenem Wert', () => {
    expect(run(['vintage', '>=', 2019])).toEqual([2, 3]);
    expect(run(['vintage', '<', 2019])).toEqual([1]);
    expect(run(['vintage', '<=', 2019])).toEqual([1, 2]);
    expect(run(['vintage', '>', 2021])).toEqual([]);
    expect(run(['bought', '>=', new Date(2026, 3, 1)])).toEqual([2]);
  });

  it('Bereich mit halber Grenze und mit beiden Grenzen', () => {
    expect(run(['vintage', 'between', [2019, null]])).toEqual([2, 3]);
    expect(run(['vintage', 'between', [null, 2016]])).toEqual([1]);
    expect(run(['bought', 'between', [new Date(2026, 2, 1), new Date(2026, 2, 31)]])).toEqual([1]);
  });

  it('Textsuche ohne Beachtung von Groß-/Kleinschreibung', () => {
    expect(run(['grape', 'contains', 'merlot'])).toEqual([1, 2]);
    expect(run(['grape', 'notcontains', 'Merlot'])).toEqual([3, 4]);
    expect(run(['country', 'startswith', 'ita'])).toEqual([1, 3]);
    expect(run(['country', 'endswith', 'ien'])).toEqual([1, 2, 3]);
  });

  it('anyof und noneof mit Auswahlliste', () => {
    expect(run(['country', 'anyof', ['Italien', 'Spanien']])).toEqual([1, 2, 3]);
    expect(run(['country', 'noneof', ['Italien']])).toEqual([2, 4]);
  });

  it('isblank und isnotblank', () => {
    expect(run(['country', 'isblank'])).toEqual([4]);
    expect(run(['grape', 'isnotblank'])).toEqual([1, 2]);
  });

  it('verknüpft mit und, oder und Negation, auch verschachtelt', () => {
    expect(run([['type', '=', 'Rot'], 'and', [['country', '=', 'Italien'], 'or', ['country', '=', 'Spanien']]])).toEqual([1, 2]);
    expect(run([['type', '=', 'Rot'], 'and', ['!', ['country', '=', 'Italien']]])).toEqual([2]);
    expect(run(['!', [['type', '=', 'Rot'], 'or', ['!', ['country', '=', 'Italien']]]])).toEqual([3]);
  });

  it('ignoriert ungültige Gruppenformen ohne Absturz', () => {
    expect(compileFilter(['a', 'x', 'y'])).toBeNull();
    expect(compileFilter(['and', 'or'])).toBeNull();
  });
});
