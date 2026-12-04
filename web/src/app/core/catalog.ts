import { CatalogWine } from './models';

/** Text searches shorter than this are not sent (too many hits). */
export const MIN_CATALOG_QUERY = 3;

/** Debounce for the catalog search while typing (ms). */
export const CATALOG_SEARCH_DELAY = 250;

export function shouldSearchCatalog(text: string): boolean {
  return text.trim().length >= MIN_CATALOG_QUERY;
}

/** "Tenuta San Guido · 2021 · 0,75 l · Italien, Toskana" – the line under a catalog hit. */
export function catalogSubtitle(wine: CatalogWine): string {
  const parts: string[] = [];
  if (wine.producer) parts.push(wine.producer);
  if (wine.vintage !== null) parts.push(String(wine.vintage));
  if (wine.bottleSizeMl !== 750) parts.push(`${(wine.bottleSizeMl / 1000).toLocaleString('de-DE')} l`);
  const origin = [wine.country?.name, wine.region?.name].filter(Boolean).join(', ');
  if (origin) parts.push(origin);
  return parts.join(' · ');
}

/** Label of the action button: own wines get bottles added, others are taken into the cellar. */
export function catalogActionLabel(wine: CatalogWine): string {
  return wine.ownWineId ? 'Flaschen hinzufügen' : 'In den Keller übernehmen';
}
