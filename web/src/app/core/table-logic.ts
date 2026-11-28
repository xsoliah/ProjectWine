/**
 * Reine Logik der eigenen Tabelle (ohne Oberfläche): Sortierung, gespeicherter Zustand, Spaltenfilter als Teil des
 * Filterausdrucks. Die Komponente `shared/list-table.ts` nutzt diese Funktionen.
 */
import { groupParts, isCondition, isNegation } from './filter-eval';
import { FilterExpr, andFilters } from './filter-expr';
import { ListField, Rec } from './list-model';

export interface SortState {
  key: string;
  dir: 'asc' | 'desc';
}

export interface TableState {
  /** Feldschlüssel in angezeigter Reihenfolge. */
  order: string[];
  /** Ausgeblendete Spalten (Namensspalte nie). */
  hidden: string[];
  /** Spaltenbreiten in Pixeln je Feldschlüssel. */
  widths: Record<string, number>;
  sort: SortState | null;
}

export function defaultTableState<T>(fields: readonly ListField<T>[]): TableState {
  return {
    order: fields.map((f) => f.key),
    hidden: fields.filter((f) => f.column !== 'default').map((f) => f.key),
    widths: {},
    sort: null,
  };
}

/** Liest den gespeicherten Zustand; defekte oder unbekannte Angaben fallen auf den Standard zurück. */
export function parseTableState<T>(raw: string | null | undefined, fields: readonly ListField<T>[]): TableState {
  const base = defaultTableState(fields);
  if (!raw) return base;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return base;
  }
  if (!data || typeof data !== 'object') return base;
  const d = data as Partial<Record<keyof TableState, unknown>>;
  const keys = new Set(fields.map((f) => f.key));
  const strings = (v: unknown) => (Array.isArray(v) ? v.filter((k): k is string => typeof k === 'string' && keys.has(k)) : null);

  const order = strings(d.order);
  const orderFull = order ? [...new Set([...order, ...base.order])] : base.order;
  const hiddenList = strings(d.hidden);
  const first = fields.find((f) => f.column)?.key;
  const hidden = hiddenList ? hiddenList.filter((k) => k !== first) : base.hidden;

  const widths: Record<string, number> = {};
  if (d.widths && typeof d.widths === 'object') {
    for (const [k, v] of Object.entries(d.widths as Record<string, unknown>)) {
      if (keys.has(k) && typeof v === 'number' && Number.isFinite(v) && v >= 40 && v <= 2000) widths[k] = v;
    }
  }
  let sort: SortState | null = null;
  const s = d.sort as Partial<SortState> | null | undefined;
  if (s && typeof s.key === 'string' && keys.has(s.key) && (s.dir === 'asc' || s.dir === 'desc')) {
    sort = { key: s.key, dir: s.dir };
  }
  return { order: orderFull, hidden, widths, sort };
}

// ----- Sortierung -----

/** Vergleich je Feldtyp; leere Werte stehen immer am Ende (unabhängig von der Richtung). */
export function compareValues(a: unknown, b: unknown, type: ListField<unknown>['type'], dir: 'asc' | 'desc'): number {
  const aEmpty = a === null || a === undefined || a === '';
  const bEmpty = b === null || b === undefined || b === '';
  if (aEmpty || bEmpty) return aEmpty === bEmpty ? 0 : aEmpty ? 1 : -1;
  const sign = dir === 'asc' ? 1 : -1;
  if (type === 'number' || type === 'date') {
    const x = a instanceof Date ? a.getTime() : Number(a);
    const y = b instanceof Date ? b.getTime() : Number(b);
    return (x - y) * sign;
  }
  return String(a).localeCompare(String(b), 'de', { sensitivity: 'base' }) * sign;
}

/** Sortiert Datensätze nach dem Feld; ohne Sortierung bleibt die Reihenfolge. */
export function sortRecords<T>(records: readonly Rec<T>[], fields: readonly ListField<T>[], sort: SortState | null): Rec<T>[] {
  const out = [...records];
  if (!sort) return out;
  const field = fields.find((f) => f.key === sort.key);
  if (!field) return out;
  return out.sort((a, b) => {
    // Leere Werte bleiben unten, auch bei absteigender Sortierung.
    const av = a[sort.key];
    const bv = b[sort.key];
    return compareValues(av, bv, field.type, sort.dir);
  });
}

// ----- Spaltenfilter im Ausdruck -----

/** Oberste Teile der Verknüpfung (bei „und“ die Glieder, sonst der ganze Ausdruck). */
function conjuncts(expr: FilterExpr | null): unknown[] {
  if (!expr || expr.length === 0) return [];
  const group = groupParts(expr);
  if (group && group.op === 'and') return group.items;
  return [expr];
}

/** Ob ein Teil ausschließlich das Feld `key` betrifft (dann gehört es zum Spaltenfilter). */
function onlyField(e: unknown, key: string): boolean {
  if (isCondition(e)) return e[0] === key;
  if (isNegation(e)) return onlyField(e[1], key);
  const group = groupParts(e);
  return group !== null && group.items.every((i) => onlyField(i, key));
}

/** Ersetzt den Spaltenfilter des Feldes `key` im Ausdruck; `condition` = `null` entfernt ihn. */
export function replaceColumnFilter(expr: FilterExpr | null, key: string, condition: FilterExpr | null): FilterExpr | null {
  const kept = conjuncts(expr).filter((c) => !onlyField(c, key));
  return andFilters(...(kept as FilterExpr[]), condition);
}

/** Gewählte Werte eines Spaltenfilters (`null` = „(Leer)“), damit der Kopf sie wieder anzeigen kann. */
export function columnFilterValues(expr: FilterExpr | null, key: string): (string | number | null)[] | null {
  const part = conjuncts(expr).find((c) => onlyField(c, key));
  if (!part) return null;
  if (isCondition(part) && part[1] === '=') return [part[2] as string | number | null];
  const group = groupParts(part);
  if (!group || group.op !== 'or') return null;
  const values: (string | number | null)[] = [];
  for (const item of group.items) {
    if (!isCondition(item) || item[1] !== '=') return null;
    values.push(item[2] as string | number | null);
  }
  return values;
}

/** Text eines „enthält“-Filters der Filterzeile für das Feld `key`. */
export function containsValue(expr: FilterExpr | null, key: string): string | null {
  const part = conjuncts(expr).find((c) => isCondition(c) && c[0] === key && c[1] === 'contains');
  return isCondition(part) ? String(part[2] ?? '') : null;
}

/** Bedingung für eine Auswahl von Werten („oder“); leere Auswahl = kein Filter. */
export function valuesCondition(key: string, values: readonly (string | number | null)[]): FilterExpr | null {
  const parts = values.map((v) => [key, '=', v === '' ? null : v] as unknown[]);
  if (parts.length === 0) return null;
  if (parts.length === 1) return parts[0] as FilterExpr;
  return parts.reduce<unknown[]>((acc, p) => (acc.length === 0 ? [p] : [...acc, 'or', p]), []) as FilterExpr;
}

// ----- Sichtbare Spalten -----

/** Spalten in gespeicherter Reihenfolge, ohne ausgeblendete (die Namensspalte bleibt immer). */
export function visibleColumns<T>(fields: readonly ListField<T>[], state: TableState): ListField<T>[] {
  const columns = fields.filter((f) => f.column);
  const byKey = new Map(columns.map((f) => [f.key, f]));
  const hidden = new Set(state.hidden);
  const first = columns[0]?.key;
  return state.order
    .map((k) => byKey.get(k))
    .filter((f): f is ListField<T> => !!f)
    .filter((f) => f.key === first || !hidden.has(f.key));
}
