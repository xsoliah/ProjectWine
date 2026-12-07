import { dateRange } from '../../core/date-range';
import { FilterExpr } from '../../core/filter-expr';
import { wineTypeLabel } from '../../core/labels';
import { Tasting } from '../../core/models';
import { StatRow, StatTile, averageOf, compareRows, percent, tile } from '../../core/stats';
import { ratingText } from '../../shared/star-rating.logic';
import { SOURCE_CELLAR, SOURCE_TASTING, sourceLabel } from '../../core/tasting';
import { localDay } from './tastings.views';

export const NO_RATING = 'Ohne Bewertung';
export const NO_VALUE = 'Ohne Angabe';
const SOURCES = [SOURCE_TASTING, SOURCE_CELLAR];

export interface TastingStats {
  tiles: StatTile[];
  byYear: StatRow[];
  bySource: StatRow[];
  byType: StatRow[];
  byGrape: StatRow[];
  byRating: StatRow[];
}

type Key = string | number | null;

/**
 * Zeilen einer Aufteilung: Anzahl Verkostungen (im Feld `bottles`, die Statistik-Liste ist dieselbe wie beim Archiv)
 * und Anteil an allen Verkostungen. Eine Verkostung kann mehreren Schlüsseln angehören (Cuvée → mehrere Rebsorten).
 */
function split(
  tastings: readonly Tasting[],
  keysOf: (t: Tasting) => Key[],
  labelOf: (key: Key) => string,
  filterOf: (key: Key) => FilterExpr | null,
  sort: (a: StatRow, b: StatRow) => number,
): StatRow[] {
  const groups = new Map<Key, number>();
  for (const t of tastings) for (const key of keysOf(t)) groups.set(key, (groups.get(key) ?? 0) + 1);
  return [...groups]
    .map(([key, count]) => ({ label: labelOf(key), bottles: count, share: percent(count, tastings.length), value: null, filter: filterOf(key) }))
    .sort(sort);
}

export function tastingStats(tastings: readonly Tasting[]): TastingStats {
  const empty = tastings.length === 0;
  const eq = (field: string) => (key: Key) => [[field, '=', key]] as FilterExpr;
  const byCount = (a: StatRow, b: StatRow): number => compareRows(a, b);
  const text = (key: Key): string => (key === null ? NO_VALUE : String(key));

  return {
    tiles: [
      tile('tastings', 'Verkostungen', 'integer', empty ? null : tastings.length),
      tile('rating', 'Ø Bewertung', 'decimal1', averageOf(tastings, (t) => t.rating)),
      tile('alcohol', 'Ø Alkohol (%)', 'decimal1', averageOf(tastings, (t) => t.alcoholPercent)),
    ],
    byYear: split(
      tastings,
      (t) => [localDay(t.tastedAt).getFullYear()],
      text,
      (key) => {
        const range = dateRange({ year: Number(key) });
        return range ? [['date', '>=', range[0]], 'and', ['date', '<=', range[1]]] : null;
      },
      (a, b) => Number(b.label) - Number(a.label),
    ),
    bySource: split(
      tastings,
      (t) => [sourceLabel(t)],
      text,
      eq('source'),
      (a, b) => SOURCES.indexOf(a.label) - SOURCES.indexOf(b.label),
    ),
    byType: split(tastings, (t) => [t.type === null ? null : wineTypeLabel(t.type)], text, eq('type'), byCount),
    byGrape: split(
      tastings,
      (t) => (t.grapes.length === 0 ? [null] : t.grapes.map((g) => g.name)),
      text,
      (key) => (key === null ? null : ([['grape', 'contains', key]] as FilterExpr)),
      byCount,
    ),
    byRating: split(
      tastings,
      (t) => [t.rating],
      (key) => (key === null ? NO_RATING : ratingText(Number(key))),
      eq('rating'),
      (a, b) => compareRows(a, b, [NO_RATING]),
    ),
  };
}
