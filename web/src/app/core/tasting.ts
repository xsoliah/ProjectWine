import { CaptureDetail, CatalogWine, Field, GrapeEntry, Tasting, TastingLookup, TastingSuggestion, WineType } from './models';

/** Values of the tasting form as the form holds them. */
export interface TastingInitial {
  producer: string;
  name: string;
  vintage: number | null;
  alcohol: string;
  type: WineType | null;
  grapes: GrapeEntry[];
  /** Linked wine of the shared catalog (its label is shown with the entry). */
  catalogWineId?: string | null;
}

export const EMPTY_TASTING: TastingInitial = { producer: '', name: '', vintage: null, alcohol: '', type: null, grapes: [] };

/** "13,5" or "13.5" → 13.5; empty → `null`; anything else (or outside 0–25) → `'invalid'`. */
export function parseAlcohol(text: string): number | null | 'invalid' {
  const trimmed = text.trim().replace(/\s*%$/, '').replace(',', '.');
  if (trimmed === '') return null;
  if (!/^\d{1,2}(\.\d+)?$/.test(trimmed)) return 'invalid';
  const value = Number(trimmed);
  return value >= 0 && value <= 25 ? Math.round(value * 10) / 10 : 'invalid';
}

/** Alcohol as shown in the form and lists: German decimal comma. */
export function alcoholText(value: number | null): string {
  return value === null ? '' : String(value).replace('.', ',');
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** Value of a `datetime-local` input (local time, minutes) for an instant. */
export function toLocalInput(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** UTC instant (ISO) of a `datetime-local` value; `null` when empty or invalid. */
export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Display of a tasting time: "29.11.2026, 19:30". */
export function formatTastedAt(iso: string, dateOnly = false): string {
  return new Date(iso).toLocaleString('de-DE', dateOnly ? { dateStyle: 'medium' } : { dateStyle: 'medium', timeStyle: 'short' });
}

export const SOURCE_CELLAR = 'Aus dem Keller';
export const SOURCE_TASTING = 'Verkostung';

/** Getrunkene Kellerflasche (nur lesend im Verkostungsbuch, bearbeitet wird der Archiveintrag). */
export function isFromCellar(t: { source?: string | null }): boolean {
  return t.source === 'Cellar';
}

/** Herkunft eines Eintrags im Verkostungsbuch: „Verkostung“ oder „Aus dem Keller“. */
export function sourceLabel(t: { source?: string | null }): string {
  return isFromCellar(t) ? SOURCE_CELLAR : SOURCE_TASTING;
}

/** „Blaufränkisch 60 %, Zweigelt 25 %, St. Laurent“ (Anteil nur, wenn bekannt). */
export function grapeText(grapes: readonly { name: string; percent: number | null }[]): string {
  return grapes.map((g) => (g.percent === null ? g.name : `${g.name} ${g.percent} %`)).join(', ');
}

export function tastingTitle(t: { name: string | null; producer: string | null }): string {
  return t.name ?? t.producer ?? 'Ohne Bezeichnung';
}

/** One line for a suggestion: "Sassicaia · Tenuta San Guido · 2021". */
export function suggestionLabel(s: TastingSuggestion): string {
  return [s.name, s.producer, s.vintage].filter((p) => p !== null && p !== '').join(' · ');
}

export const SUGGESTION_SOURCE_LABELS: Record<TastingSuggestion['source'], string> = {
  Tasting: 'Verkostung',
  Cellar: 'Keller',
  Archive: 'Archiv',
  Catalog: 'Weinkatalog',
  Web: 'Aus dem Web (KI)',
};

/** Prefill of the form from a suggestion. */
export function suggestionToInitial(s: TastingSuggestion): TastingInitial {
  return {
    producer: s.producer ?? '',
    name: s.name ?? '',
    vintage: s.vintage,
    alcohol: alcoholText(s.alcoholPercent),
    type: s.type,
    grapes: s.grapes.map((g) => ({ name: g.name, percent: g.percent })),
    catalogWineId: s.catalogWineId ?? null,
  };
}

/** Prefill from a wine of the shared catalog (linked, so the entry shows its label). */
export function catalogToTastingInitial(c: CatalogWine): TastingInitial {
  return {
    producer: c.producer ?? '',
    name: c.name,
    vintage: c.vintage,
    alcohol: '',
    type: c.type,
    grapes: c.grapes.map((g) => ({ name: g.name, percent: g.percent })),
    catalogWineId: c.id,
  };
}

/** Prefill from a finished photo draft. */
export function captureToTastingInitial(d: CaptureDetail): TastingInitial {
  return {
    producer: d.producer?.value ?? '',
    name: d.name?.value ?? '',
    vintage: d.vintage?.value ?? null,
    alcohol: alcoholText(d.alcoholPercent?.value ?? null),
    type: d.type?.value ?? null,
    grapes: d.grapes.map((g) => ({ name: g.name, percent: g.percent })),
    catalogWineId: d.catalogMatch?.id ?? d.existingWine?.catalogWineId ?? null,
  };
}

/** Which of the recognised values came from the label and which from the web (hint above the form). */
export function captureOrigins(d: CaptureDetail): { label: string[]; web: string[] } {
  const entries: [string, Field<unknown> | null | undefined][] = [
    ['Weingut', d.producer],
    ['Bezeichnung', d.name],
    ['Jahrgang', d.vintage],
    ['Alkohol', d.alcoholPercent],
    ['Weinart', d.type],
  ];
  const label: string[] = [];
  const web: string[] = [];
  for (const [title, field] of entries) {
    if (!field) continue;
    (field.source === 'Label' ? label : web).push(title);
  }
  if (d.grapes.length > 0) (d.grapes.every((g) => g.source === 'Label') ? label : web).push('Rebsorten');
  return { label, web };
}

/** Form values of a saved tasting. */
export function tastingToInitial(t: Tasting): TastingInitial {
  return {
    producer: t.producer ?? '',
    name: t.name ?? '',
    vintage: t.vintage,
    alcohol: alcoholText(t.alcoholPercent),
    type: t.type,
    grapes: t.grapes.map((g) => ({ name: g.name, percent: g.percent })),
    catalogWineId: t.catalogWineId ?? null,
  };
}

/** The AI search result as a suggestion, so it is shown and applied like the local ones. */
export function lookupToSuggestion(l: TastingLookup): TastingSuggestion {
  return {
    producer: l.producer,
    name: l.name,
    vintage: l.vintage,
    alcoholPercent: l.alcoholPercent,
    type: l.type,
    grapes: l.grapes.map((g) => ({ id: '', name: g.name, percent: g.percent })),
    source: 'Web',
    score: 1,
  };
}
