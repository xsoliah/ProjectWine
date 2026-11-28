import { Country, Region } from './models';

/**
 * Same rule as the API (OriginName.Fold): names are compared without case, accents,
 * punctuation and extra spaces ("Côtes-du-Rhône" equals "cotes du rhone").
 */
export function normalizeOrigin(name: string | null | undefined): string {
  return (name ?? '')
    .trim()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .toLocaleUpperCase('de');
}

const matches = (item: { name: string; aliases?: { name: string }[] | null }, key: string): boolean =>
  normalizeOrigin(item.name) === key || (item.aliases ?? []).some((a) => normalizeOrigin(a.name) === key);

/** Exact match by name or alias (the API also finds language variants and typos: see resolve). */
export function findCountry(countries: readonly Country[], name: string | null | undefined): Country | null {
  const key = normalizeOrigin(name);
  return key ? (countries.find((c) => matches(c, key)) ?? null) : null;
}

export function findRegion(country: Country | null, name: string | null | undefined): Region | null {
  const key = normalizeOrigin(name);
  return country && key ? (country.regions.find((r) => matches(r, key)) ?? null) : null;
}

/** A region with its depth in the hierarchy, in tree order (parents before their children, siblings by name). */
export interface RegionRow {
  region: Region;
  depth: number;
  /** "Bolgheri, Toskana": the region and its parents. */
  path: string;
}

export function regionRows(country: Country | null): RegionRow[] {
  if (!country) return [];
  const byParent = new Map<string | null, Region[]>();
  const ids = new Set(country.regions.map((r) => r.id));
  for (const region of country.regions) {
    const parent = region.parentRegionId && ids.has(region.parentRegionId) ? region.parentRegionId : null;
    byParent.set(parent, [...(byParent.get(parent) ?? []), region]);
  }
  const rows: RegionRow[] = [];
  const walk = (parent: string | null, depth: number, parentPath: string | null): void => {
    const siblings = (byParent.get(parent) ?? []).sort((a, b) => a.name.localeCompare(b.name, 'de'));
    for (const region of siblings) {
      const path = parentPath ? `${region.name}, ${parentPath}` : region.name;
      rows.push({ region, depth, path });
      walk(region.id, depth + 1, path);
    }
  };
  walk(null, 0, null);
  return rows;
}

/** The region and all regions below it (used to prevent moving a region below itself). */
export function descendantIds(country: Country, regionId: string): Set<string> {
  const result = new Set([regionId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const r of country.regions) {
      if (r.parentRegionId && result.has(r.parentRegionId) && !result.has(r.id)) {
        result.add(r.id);
        grew = true;
      }
    }
  }
  return result;
}

/** "Bolgheri, Toskana, Italien", "Toskana, Italien", "Italien" or null. */
export function formatOrigin(
  country: { name: string } | null,
  region: { name: string } | null,
  parents: readonly { name: string }[] = [],
): string | null {
  const parts = [region?.name, ...parents.map((p) => p.name), country?.name].filter((p): p is string => !!p);
  return parts.length ? parts.join(', ') : null;
}
