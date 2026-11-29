import { GrapeEntry, GrapeVariety, WineGrapeRequest } from '../core/models';
import { normalizeOrigin } from '../core/origins';

export function findGrape(varieties: readonly GrapeVariety[], name: string): GrapeVariety | null {
  const key = normalizeOrigin(name);
  return key ? (varieties.find((v) => normalizeOrigin(v.name) === key) ?? null) : null;
}

/** A grape offered while typing: one of the user's own varieties (`known`) or a common one they do not have yet. */
export interface GrapeSuggestion {
  name: string;
  known: boolean;
}

const MIN_SCORE = 0.6;

function allowedEdits(length: number): number {
  return length <= 3 ? 0 : length <= 6 ? 1 : 2;
}

/** Levenshtein distance; returns `max + 1` as soon as it is clearly larger than `max`. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + cost);
      rowMin = Math.min(rowMin, current[j]);
    }
    if (rowMin > max) return max + 1;
    previous = current;
  }
  return previous[b.length];
}

function wordScore(q: string, t: string): number {
  if (q === t) return 1;
  if (q.length >= 2 && t.startsWith(q)) return 0.9;
  const allowed = allowedEdits(q.length);
  if (allowed === 0) return 0;
  const d = editDistance(q, t, allowed);
  if (d <= allowed) return 0.85 - 0.1 * d;
  if (t.length > q.length) {
    const dp = editDistance(q, t.slice(0, q.length), allowed);
    if (dp <= allowed) return 0.8 - 0.1 * dp;
  }
  return 0;
}

/** 0..1: how well every typed word matches some word of the name (case, accents and word order do not matter). */
export function grapeScore(query: string, name: string): number {
  const q = normalizeOrigin(query).split(' ').filter(Boolean);
  const t = normalizeOrigin(name).split(' ').filter(Boolean);
  if (q.length === 0 || t.length === 0) return 0;
  return q.reduce((sum, word) => sum + Math.max(...t.map((w) => wordScore(word, w))), 0) / q.length;
}

/**
 * Typo-tolerant suggestions for the grape field: the user's own varieties first, then common ones they do not have yet.
 * Varieties already in `entries` are left out.
 */
export function suggestGrapes(
  text: string,
  varieties: readonly GrapeVariety[],
  entries: readonly GrapeEntry[],
  standard: readonly string[] = [],
  max = 6,
): GrapeSuggestion[] {
  if (normalizeOrigin(text).length < 2) return [];
  const candidates: GrapeSuggestion[] = varieties
    .filter((v) => !hasEntry(entries, v.name))
    .map((v) => ({ name: v.name, known: true }));
  for (const name of standard) {
    if (!findGrape(varieties, name) && !hasEntry(entries, name)) candidates.push({ name, known: false });
  }
  return candidates
    .map((c) => ({ c, score: grapeScore(text, c.name) }))
    .filter((x) => x.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score || Number(b.c.known) - Number(a.c.known) || a.c.name.localeCompare(b.c.name, 'de'))
    .slice(0, max)
    .map((x) => x.c);
}

export function hasEntry(entries: readonly GrapeEntry[], name: string): boolean {
  const key = normalizeOrigin(name);
  return entries.some((e) => normalizeOrigin(e.name) === key);
}

/** Moves the entry at `index` by `delta` (-1 up, +1 down); out-of-range moves return the list unchanged. */
export function moveEntry<T>(entries: readonly T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (index < 0 || index >= entries.length || target < 0 || target >= entries.length) return [...entries];
  const copy = [...entries];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return copy;
}

export function sumPercent(entries: readonly GrapeEntry[]): number {
  return entries.reduce((sum, e) => sum + (e.percent ?? 0), 0);
}

/** Same rule as the API: 1 grape = single-varietal, 2+ = cuvée. */
export function classify(count: number): 'Rebsortenrein' | 'Cuvée' | null {
  return count === 0 ? null : count === 1 ? 'Rebsortenrein' : 'Cuvée';
}

/** Entry names that do not exist in the user's list yet. */
export function unknownNames(entries: readonly GrapeEntry[], varieties: readonly GrapeVariety[]): string[] {
  return entries.filter((e) => !findGrape(varieties, e.name)).map((e) => e.name);
}

/** Turns the entries into API requests; all names must be known (see `unknownNames`). */
export function toRequests(entries: readonly GrapeEntry[], varieties: readonly GrapeVariety[]): WineGrapeRequest[] {
  return entries.map((e) => {
    const variety = findGrape(varieties, e.name);
    if (!variety) throw new Error(`Unbekannte Rebsorte ${e.name}`);
    return { grapeId: variety.id, percent: e.percent };
  });
}
