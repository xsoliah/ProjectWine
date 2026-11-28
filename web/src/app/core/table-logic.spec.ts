import { describe, expect, it } from 'vitest';
import { FilterExpr } from './filter-expr';
import { ListField, toRecords } from './list-model';
import {
  columnFilterValues,
  defaultTableState,
  parseTableState,
  replaceColumnFilter,
  sortRecords,
  valuesCondition,
  visibleColumns,
} from './table-logic';

interface Wine {
  name: string;
  vintage: number | null;
  bought: Date | null;
  country: string | null;
}

const fields: ListField<Wine>[] = [
  { key: 'name', title: 'Name', type: 'string', value: (w) => w.name, column: 'default' },
  { key: 'vintage', title: 'Jahrgang', type: 'number', value: (w) => w.vintage, column: 'default' },
  { key: 'bought', title: 'Gekauft', type: 'date', value: (w) => w.bought, column: 'optional' },
  { key: 'country', title: 'Land', type: 'string', value: (w) => w.country, column: 'optional' },
  { key: 'internal', title: 'Intern', type: 'string', value: () => null },
];

const wines: Wine[] = [
  { name: 'beta', vintage: 2018, bought: new Date(2020, 0, 1), country: 'Italien' },
  { name: 'Alpha', vintage: null, bought: null, country: 'Spanien' },
  { name: 'gamma', vintage: 2021, bought: new Date(2019, 0, 1), country: null },
];
const records = toRecords(wines, fields);
const names = (sort: Parameters<typeof sortRecords>[2]) => sortRecords(records, fields, sort).map((r) => (r.__row as Wine).name);

describe('sortRecords', () => {
  it('ohne Sortierung bleibt die Reihenfolge', () => {
    expect(names(null)).toEqual(['beta', 'Alpha', 'gamma']);
  });

  it('Text ohne Beachtung der Groß-/Kleinschreibung, leere Werte am Ende', () => {
    expect(names({ key: 'name', dir: 'asc' })).toEqual(['Alpha', 'beta', 'gamma']);
    expect(names({ key: 'name', dir: 'desc' })).toEqual(['gamma', 'beta', 'Alpha']);
  });

  it('Zahlen numerisch, leere Werte bleiben unten auch absteigend', () => {
    expect(names({ key: 'vintage', dir: 'asc' })).toEqual(['beta', 'gamma', 'Alpha']);
    expect(names({ key: 'vintage', dir: 'desc' })).toEqual(['gamma', 'beta', 'Alpha']);
  });

  it('Daten chronologisch', () => {
    expect(names({ key: 'bought', dir: 'asc' })).toEqual(['gamma', 'beta', 'Alpha']);
  });
});

describe('Spaltenfilter im Ausdruck', () => {
  it('setzt, liest und ersetzt den Filter eines Feldes ohne andere Teile zu verlieren', () => {
    const base: FilterExpr = [['country', '=', 'Italien'], 'and', ['vintage', '>=', 2000]];
    const withValues = replaceColumnFilter(base, 'name', valuesCondition('name', ['beta', 'gamma']));
    expect(columnFilterValues(withValues, 'name')).toEqual(['beta', 'gamma']);
    expect(columnFilterValues(withValues, 'country')).toEqual(['Italien']);

    const replaced = replaceColumnFilter(withValues, 'name', valuesCondition('name', ['Alpha']));
    expect(columnFilterValues(replaced, 'name')).toEqual(['Alpha']);
    expect(replaced).toEqual([['country', '=', 'Italien'], 'and', ['vintage', '>=', 2000], 'and', ['name', '=', 'Alpha']]);
  });

  it('leere Auswahl entfernt den Spaltenfilter', () => {
    const expr = replaceColumnFilter(['name', '=', 'x'], 'name', valuesCondition('name', []));
    expect(expr).toBeNull();
  });

  it('„(Leer)“ wird als leerer Wert gespeichert', () => {
    const expr = valuesCondition('country', ['']);
    expect(expr).toEqual(['country', '=', null]);
  });
});

describe('gespeicherter Zustand', () => {
  it('fehlt oder ist defekt, gilt der Standard', () => {
    expect(parseTableState(null, fields)).toEqual(defaultTableState(fields));
    expect(parseTableState('{kaputt', fields)).toEqual(defaultTableState(fields));
    expect(parseTableState('"text"', fields)).toEqual(defaultTableState(fields));
  });

  it('übernimmt gültige Angaben und verwirft unbekannte Felder und Breiten', () => {
    const raw = JSON.stringify({
      order: ['country', 'unbekannt', 'name'],
      hidden: ['name', 'country', 'gibtsnicht'],
      widths: { country: 180, name: 5, nope: 200 },
      sort: { key: 'vintage', dir: 'desc' },
    });
    const state = parseTableState(raw, fields);
    expect(state.order.slice(0, 2)).toEqual(['country', 'name']);
    expect(state.hidden).toEqual(['country']);
    expect(state.widths).toEqual({ country: 180 });
    expect(state.sort).toEqual({ key: 'vintage', dir: 'desc' });
  });

  it('die erste Spalte bleibt sichtbar und Standardspalten sind sichtbar', () => {
    const state = parseTableState(JSON.stringify({ hidden: ['name', 'vintage', 'bought', 'country'] }), fields);
    expect(visibleColumns(fields, state).map((f) => f.key)).toEqual(['name']);
    expect(visibleColumns(fields, defaultTableState(fields)).map((f) => f.key)).toEqual(['name', 'vintage']);
  });
});
