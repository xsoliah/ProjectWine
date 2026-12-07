import { WINE_TYPES, wineTypeLabel } from '../../core/labels';
import { ListField } from '../../core/list-model';
import { Tasting } from '../../core/models';
import { SOURCE_CELLAR, SOURCE_TASTING, formatTastedAt, isFromCellar, sourceLabel } from '../../core/tasting';
import { RATING_LEVELS, ratingText } from '../../shared/star-rating.logic';

/** Lokaler Kalendertag eines Zeitpunkts (Mitternacht), für Datumsfilter und -statistik. */
export function localDay(iso: string): Date {
  const d = new Date(iso);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Felder des Verkostungsbuchs; die erste (Bezeichnung) ist immer sichtbar. */
export function tastingFields(): ListField<Tasting>[] {
  return [
    { key: 'name', title: 'Bezeichnung', type: 'string', value: (t) => t.name, column: 'default' },
    { key: 'producer', title: 'Weingut', type: 'string', value: (t) => t.producer, column: 'default' },
    { key: 'vintage', title: 'Jahrgang', type: 'number', value: (t) => t.vintage, column: 'default' },
    {
      key: 'grape',
      title: 'Rebsorte',
      type: 'string',
      value: () => null,
      values: (t) => t.grapes.map((g) => g.name),
      column: 'default',
    },
    { key: 'alcohol', title: 'Alkohol %', type: 'number', value: (t) => t.alcoholPercent, format: 'decimal1', column: 'default' },
    {
      key: 'type',
      title: 'Weinart',
      type: 'string',
      value: (t) => (t.type === null ? null : wineTypeLabel(t.type)),
      order: WINE_TYPES.map((t) => t.label),
      column: 'optional',
    },
    {
      key: 'rating',
      title: 'Bewertung',
      type: 'number',
      value: (t) => t.rating,
      valueText: ratingText,
      levels: RATING_LEVELS,
      column: 'default',
    },
    {
      key: 'date',
      title: 'Verkostet am',
      type: 'date',
      value: (t) => localDay(t.tastedAt),
      display: (t) => formatTastedAt(t.tastedAt, isFromCellar(t)),
      column: 'default',
    },
    {
      key: 'source',
      title: 'Herkunft',
      type: 'string',
      value: (t) => sourceLabel(t),
      order: [SOURCE_TASTING, SOURCE_CELLAR],
      column: 'optional',
    },
    { key: 'note', title: 'Notiz', type: 'string', value: (t) => t.note, column: 'optional' },
  ];
}

