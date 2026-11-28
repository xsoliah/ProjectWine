import { describe, expect, it } from 'vitest';
import { FilterExpr } from '../core/filter-expr';
import { ListField } from '../core/list-model';
import { fromExpr, toExpr } from '../core/filter-tree';

interface Wine {
  type: string;
  vintage: number | null;
  bought: Date | null;
}

const fields: ListField<Wine>[] = [
  { key: 'type', title: 'Weinart', type: 'string', value: (w) => w.type },
  { key: 'vintage', title: 'Jahrgang', type: 'number', value: (w) => w.vintage },
  { key: 'bought', title: 'Gekauft', type: 'date', value: (w) => w.bought },
];

const roundTrip = (expr: FilterExpr | null) => toExpr(fromExpr(expr, fields));

describe('Filter-Editor: Baum und Ausdruck', () => {
  it('baut verschachtelte Gruppen mit Negation wieder als Ausdruck auf', () => {
    const expr: FilterExpr = [['type', '=', 'Rot'], 'and', ['!', [['vintage', '>=', 2015], 'or', ['vintage', 'isblank']]]];
    expect(roundTrip(expr)).toEqual(expr);
  });

  it('Bereich mit einer offenen Grenze bleibt erhalten', () => {
    const expr: FilterExpr = ['vintage', 'between', [2015, null]];
    expect(roundTrip(expr)).toEqual(expr);
  });

  it('leere Bedingungen entfallen beim Übernehmen', () => {
    const tree = fromExpr([['type', '=', 'Rot'], 'and', ['vintage', '>=', null]], fields);
    expect(toExpr(tree)).toEqual(['type', '=', 'Rot']);
  });

  it('ohne Bedingungen ergibt sich kein Filter', () => {
    expect(toExpr(fromExpr(null, fields))).toBeNull();
  });

  it('ein Datum im Bereich bleibt ein Datum', () => {
    const expr: FilterExpr = ['bought', 'between', [new Date(2026, 2, 1), new Date(2026, 2, 31)]];
    expect(roundTrip(expr)).toEqual(expr);
  });
});
