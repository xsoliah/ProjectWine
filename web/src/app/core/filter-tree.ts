/**
 * Baum des Filter-Editors (ohne Oberfläche): Umwandlung zwischen Filterausdruck und bearbeitbarem Baum.
 * Gruppen mit „und“/„oder“, Negation je Knoten; leere Bedingungen entfallen beim Zurückwandeln.
 */
import { groupParts, isCondition, isNegation } from './filter-eval';
import { FilterExpr } from './filter-expr';
import { ListField, isMulti } from './list-model';

export const BLANK_OPS = ['isblank', 'isnotblank'];

/** Operatoren je Feldtyp im Filter-Editor (Stufen, Zahl/Datum, Mehrwertfeld, Text). */
export function operatorsFor<T>(f: ListField<T>): string[] {
  if (f.type === 'number' || f.type === 'date') {
    if (f.levels && f.valueText) return ['=', '<>', '<', '>', '<=', '>=', ...BLANK_OPS];
    return ['=', '<>', '<', '>', '<=', '>=', 'between', ...BLANK_OPS];
  }
  if (isMulti(f)) return ['contains', 'notcontains', ...BLANK_OPS];
  return ['=', '<>', '<', '>', '<=', '>=', 'contains', 'notcontains', 'startswith', 'endswith', ...BLANK_OPS];
}

/** Wählbare Werte eines Textfelds: feste Reihenfolge `order`, sonst Werte aus den Daten; Mehrwertfelder frei. */
export function lookupValues<T>(f: ListField<T>, options: Record<string, readonly string[]>): readonly string[] | null {
  if (f.type !== 'string' || isMulti(f)) return null;
  const values = f.order ?? options[f.key];
  return values && values.length > 0 ? values : null;
}

export interface CondNode {
  kind: 'cond';
  id: number;
  field: string;
  op: string;
  value: unknown;
  value2: unknown;
  negated: boolean;
}

export interface GroupNode {
  kind: 'group';
  id: number;
  op: 'and' | 'or';
  items: Node[];
  negated: boolean;
}

export type Node = CondNode | GroupNode;

let nextId = 1;

export function newId(): number {
  return nextId++;
}

/** Baut den Knoten aus einem Ausdruck; ungültige Teile werden zu einer leeren Bedingung. */
export function fromExpr<T>(e: unknown, fields: readonly ListField<T>[]): Node {
  const first = fields.find((f) => f.key)?.key ?? '';
  if (isCondition(e)) {
    const [field, op, value] = e;
    const between = op === 'between' && Array.isArray(value);
    return {
      kind: 'cond',
      id: newId(),
      field,
      op,
      value: between ? (value as unknown[])[0] : (value ?? null),
      value2: between ? (value as unknown[])[1] : null,
      negated: false,
    };
  }
  if (isNegation(e)) {
    const inner = fromExpr(e[1], fields);
    if (inner.kind === 'group' && !inner.negated) {
      inner.negated = true;
      return inner;
    }
    if (inner.kind === 'cond') {
      inner.negated = true;
      return inner;
    }
    return { kind: 'group', id: newId(), op: 'and', items: [inner], negated: true };
  }
  const group = groupParts(e);
  if (group) {
    return { kind: 'group', id: newId(), op: group.op, items: group.items.map((i) => fromExpr(i, fields)), negated: false };
  }
  return { kind: 'cond', id: newId(), field: first, op: '=', value: null, value2: null, negated: false };
}

/** Ausdruck aus dem Baum; leere Bedingungen entfallen. */
export function toExpr(node: Node): FilterExpr | null {
  let expr: unknown = null;
  if (node.kind === 'cond') {
    expr = condExpr(node);
  } else {
    const parts = node.items.map((i) => toExpr(i)).filter((p): p is FilterExpr => p !== null);
    if (parts.length === 1) expr = parts[0];
    else if (parts.length > 1) expr = parts.reduce<unknown[]>((acc, p) => (acc.length === 0 ? [p] : [...acc, node.op, p]), []);
  }
  if (expr === null) return null;
  return node.negated ? (['!', expr] as FilterExpr) : (expr as FilterExpr);
}

function condExpr(node: CondNode): FilterExpr | null {
  if (!node.field) return null;
  if (BLANK_OPS.includes(node.op)) return [node.field, node.op];
  if (node.op === 'between') {
    const lo = node.value ?? null;
    const hi = node.value2 ?? null;
    if (lo === null && hi === null) return null;
    return [node.field, 'between', [lo, hi]];
  }
  if (node.value === null || node.value === undefined || node.value === '') return null;
  return [node.field, node.op, node.value];
}
