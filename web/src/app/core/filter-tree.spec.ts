import { describe, expect, it } from 'vitest';
import { ListField } from './list-model';
import { lookupValues, operatorsFor } from './filter-tree';

type Row = Record<string, never>;
const none = () => null;

const rating: ListField<Row> = { key: 'rating', title: 'Bewertung', type: 'number', value: none, levels: [1, 2, 3], valueText: String };
const vintage: ListField<Row> = { key: 'vintage', title: 'Jahrgang', type: 'number', value: none };
const bought: ListField<Row> = { key: 'bought', title: 'Gekauft', type: 'date', value: none };
const name: ListField<Row> = { key: 'name', title: 'Name', type: 'string', value: none };
const type: ListField<Row> = { key: 'type', title: 'Weinart', type: 'string', value: none, order: ['Rot', 'Weiß'] };
const grapes: ListField<Row> = { key: 'grapes', title: 'Rebsorten', type: 'string', value: none, values: () => [] };

describe('Filter-Editor: Operatoren je Feldtyp', () => {
  it('Stufen ohne „zwischen“', () => {
    expect(operatorsFor(rating)).toEqual(['=', '<>', '<', '>', '<=', '>=', 'isblank', 'isnotblank']);
  });

  it('Zahl und Datum mit „zwischen“', () => {
    expect(operatorsFor(vintage)).toContain('between');
    expect(operatorsFor(bought)).toEqual(operatorsFor(vintage));
    expect(operatorsFor(vintage)).not.toContain('contains');
  });

  it('Text mit Textvergleichen', () => {
    expect(operatorsFor(name)).toEqual(
      ['=', '<>', '<', '>', '<=', '>=', 'contains', 'notcontains', 'startswith', 'endswith', 'isblank', 'isnotblank'],
    );
  });

  it('Mehrwertfeld nur enthält/enthält nicht/leer', () => {
    expect(operatorsFor(grapes)).toEqual(['contains', 'notcontains', 'isblank', 'isnotblank']);
  });
});

describe('Filter-Editor: Werteauswahl', () => {
  it('nimmt feste Reihenfolge vor den Daten', () => {
    expect(lookupValues(type, { type: ['Rosé'] })).toEqual(['Rot', 'Weiß']);
  });

  it('nimmt sonst die Werte aus den Daten', () => {
    expect(lookupValues(name, { name: ['A', 'B'] })).toEqual(['A', 'B']);
    expect(lookupValues(name, {})).toBeNull();
  });

  it('keine Auswahl bei Zahl, Datum und Mehrwertfeld', () => {
    expect(lookupValues(vintage, {})).toBeNull();
    expect(lookupValues(bought, {})).toBeNull();
    expect(lookupValues(grapes, { grapes: ['Merlot'] })).toBeNull();
  });
});
