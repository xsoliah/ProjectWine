/**
 * Eigene Auswertung des Filterausdrucks (ersetzt die DevExtreme-Abfrage). Der Ausdruck hat das Listenformat aus
 * filter-expr.ts; hier wird er in ein Prädikat über Datensätze übersetzt.
 *
 * Regeln wie bisher: Text ohne Beachtung von Groß-/Kleinschreibung bei „enthält“/„beginnt mit“/„endet mit“;
 * Vergleiche mit einem leeren Wert sind falsch; leere Bedingungen (Bereich ohne Grenzen, Auswahl ohne Werte)
 * entfallen aus der Verknüpfung.
 */

export type Predicate = (record: Record<string, unknown>) => boolean;

const COMPARE_OPS = ['=', '<>', '<', '>', '<=', '>=', 'contains', 'notcontains', 'startswith', 'endswith'];
const LIST_OPS = ['between', 'anyof', 'noneof'];
const BLANK_OPS = ['isblank', 'isnotblank'];
const ALL_OPS = [...COMPARE_OPS, ...LIST_OPS, ...BLANK_OPS];
const GROUP_OPS = ['and', 'or'];

export function isCondition(e: unknown): e is [string, string, unknown?] {
  return (
    Array.isArray(e) &&
    typeof e[0] === 'string' &&
    e[0] !== '!' &&
    typeof e[1] === 'string' &&
    ALL_OPS.includes(e[1]) &&
    (e.length === 3 || (e.length === 2 && BLANK_OPS.includes(e[1])))
  );
}

export function isNegation(e: unknown): e is ['!', unknown] {
  return Array.isArray(e) && e.length === 2 && e[0] === '!';
}

/** Elemente einer Gruppe ohne die Verknüpfungswörter; `null`, wenn die Form keine gültige Gruppe ist. */
export function groupParts(e: unknown): { items: unknown[]; op: 'and' | 'or' } | null {
  if (!Array.isArray(e) || e.length === 0 || isCondition(e) || isNegation(e)) return null;
  const items: unknown[] = [];
  let op: 'and' | 'or' | null = null;
  let expectItem = true;
  for (const part of e) {
    if (expectItem) {
      if (typeof part === 'string' && GROUP_OPS.includes(part)) return null;
      items.push(part);
      expectItem = false;
    } else if (typeof part === 'string' && GROUP_OPS.includes(part)) {
      if (op !== null && op !== part) return null; // gemischte Verknüpfung ist mehrdeutig
      op = part as 'and' | 'or';
      expectItem = true;
    } else {
      // Implizites „und“ zwischen zwei Ausdrücken.
      if (op === 'or') return null;
      op = 'and';
      items.push(part);
    }
  }
  return expectItem ? null : { items, op: op ?? 'and' };
}

type Value = unknown;

function isEmpty(v: Value): boolean {
  return v === null || v === undefined || v === '';
}

/** Vergleichbarer Wert: Datum als Zeitstempel, Zahl als Zahl, sonst Text. */
function comparable(v: Value): number | string | null {
  if (isEmpty(v)) return null;
  if (v instanceof Date) return v.getTime();
  if (typeof v === 'number') return v;
  return String(v);
}

function equal(field: Value, target: Value): boolean {
  if (isEmpty(target)) return isEmpty(field);
  if (isEmpty(field)) return false;
  const a = comparable(field);
  const b = comparable(target);
  return a === b;
}

function order(field: Value, target: Value): number | null {
  const a = comparable(field);
  const b = comparable(target);
  if (a === null || b === null) return null;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  const x = String(a);
  const y = String(b);
  return x < y ? -1 : x > y ? 1 : 0;
}

/** Vergleich gilt nur, wenn beide Seiten einen Wert haben. */
function holds(c: number | null, test: (c: number) => boolean): boolean {
  return c !== null && test(c);
}

function text(v: Value): string {
  return isEmpty(v) ? '' : String(v instanceof Date ? v.getTime() : v);
}

function fold(s: string): string {
  return s.toLocaleLowerCase('de');
}

/** Prädikat für eine einzelne Bedingung; `null`, wenn sie keine Einschränkung ist. */
function compileCondition(field: string, op: string, value: Value): Predicate | null {
  switch (op) {
    case '=':
      return (r) => equal(r[field], value);
    case '<>':
      return (r) => !equal(r[field], value);
    case '<':
      return (r) => holds(order(r[field], value), (c) => c < 0);
    case '>':
      return (r) => holds(order(r[field], value), (c) => c > 0);
    case '<=':
      return (r) => holds(order(r[field], value), (c) => c <= 0);
    case '>=':
      return (r) => holds(order(r[field], value), (c) => c >= 0);
    case 'contains':
      return (r) => fold(text(r[field])).includes(fold(String(value ?? '')));
    case 'notcontains':
      return (r) => !fold(text(r[field])).includes(fold(String(value ?? '')));
    case 'startswith':
      return (r) => fold(text(r[field])).startsWith(fold(String(value ?? '')));
    case 'endswith':
      return (r) => fold(text(r[field])).endsWith(fold(String(value ?? '')));
    case 'between': {
      if (!Array.isArray(value) || value.length !== 2) return null;
      const [lo, hi] = value;
      const hasLo = !isEmpty(lo);
      const hasHi = !isEmpty(hi);
      if (!hasLo && !hasHi) return null;
      return (r) =>
        (!hasLo || holds(order(r[field], lo), (c) => c >= 0)) && (!hasHi || holds(order(r[field], hi), (c) => c <= 0));
    }
    case 'anyof': {
      const list = Array.isArray(value) ? value : [];
      if (list.length === 0) return null;
      return (r) => list.some((v) => equal(r[field], v));
    }
    case 'noneof': {
      const list = Array.isArray(value) ? value : [];
      if (list.length === 0) return null;
      return (r) => list.every((v) => !equal(r[field], v));
    }
    case 'isblank':
      return (r) => isEmpty(r[field]);
    case 'isnotblank':
      return (r) => !isEmpty(r[field]);
    default:
      return null;
  }
}

/**
 * Übersetzt den Ausdruck in ein Prädikat. `null` heißt „keine Einschränkung“ (leerer Ausdruck oder nur leere
 * Bedingungen). Ungültige Formen werden wie leere behandelt, ihre Gültigkeit prüft filter-expr.ts.
 */
export function compileFilter(e: unknown): Predicate | null {
  if (isCondition(e)) {
    const [field, op, value] = e;
    return compileCondition(field, op, value);
  }
  if (isNegation(e)) {
    const inner = compileFilter(e[1]);
    return inner ? (r) => !inner(r) : null;
  }
  const group = groupParts(e);
  if (!group) return null;
  const parts = group.items.map(compileFilter).filter((p): p is Predicate => p !== null);
  if (parts.length === 0) return null;
  if (group.op === 'and') return (r) => parts.every((p) => p(r));
  return (r) => parts.some((p) => p(r));
}
