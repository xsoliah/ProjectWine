import { Country, Region } from './models';
import { descendantIds, findCountry, findRegion, formatOrigin, normalizeOrigin, regionRows } from './origins';

const region = (id: string, name: string, parentRegionId: string | null = null, aliases: string[] = []): Region => ({
  id, name, wineCount: 0, directWineCount: 0, parentRegionId,
  aliases: aliases.map((a, i) => ({ id: `${id}-a${i}`, name: a })),
});

const italy: Country = {
  id: 'it', name: 'Italien', wineCount: 0, aliases: [{ id: 'it-a', name: 'Italy' }],
  regions: [
    region('bol', 'Bolgheri', 'tos'),
    region('tos', 'Toskana', null, ['Tuscany']),
    region('pie', 'Piemont'),
  ],
};
const austria: Country = { id: 'at', name: 'Österreich', wineCount: 0, regions: [], aliases: [] };

describe('origins', () => {
  it('normalizes trimmed and case-insensitive', () => {
    expect(normalizeOrigin('  österreich ')).toBe(normalizeOrigin('Österreich'));
  });

  it('ignores accents and punctuation like the API', () => {
    expect(normalizeOrigin('Côtes-du-Rhône')).toBe('COTES DU RHONE');
    expect(normalizeOrigin('Médoc')).toBe(normalizeOrigin('medoc'));
    expect(normalizeOrigin('Weißburgunder')).toBe('WEISSBURGUNDER');
  });

  it('finds countries and regions by name', () => {
    expect(findCountry([italy, austria], ' italien')).toBe(italy);
    expect(findCountry([italy, austria], 'Portugal')).toBeNull();
    expect(findCountry([italy], '')).toBeNull();
    expect(findRegion(italy, 'TOSKANA')?.id).toBe('tos');
    expect(findRegion(austria, 'Toskana')).toBeNull();
    expect(findRegion(null, 'Toskana')).toBeNull();
  });

  it('finds countries and regions by alias', () => {
    expect(findCountry([italy, austria], 'Italy')).toBe(italy);
    expect(findRegion(italy, 'tuscany')?.id).toBe('tos');
  });

  it('lists regions in tree order with depth and path', () => {
    const rows = regionRows(italy).map((r) => [r.region.name, r.depth, r.path]);
    expect(rows).toEqual([
      ['Piemont', 0, 'Piemont'],
      ['Toskana', 0, 'Toskana'],
      ['Bolgheri', 1, 'Bolgheri, Toskana'],
    ]);
    expect(regionRows(null)).toEqual([]);
  });

  it('finds a region with everything below it', () => {
    expect([...descendantIds(italy, 'tos')].sort()).toEqual(['bol', 'tos']);
    expect([...descendantIds(italy, 'bol')]).toEqual(['bol']);
  });

  it('formats region, parents and country', () => {
    expect(formatOrigin({ name: 'Italien' }, { name: 'Toskana' })).toBe('Toskana, Italien');
    expect(formatOrigin({ name: 'Italien' }, { name: 'Bolgheri' }, [{ name: 'Toskana' }])).toBe('Bolgheri, Toskana, Italien');
    expect(formatOrigin({ name: 'Italien' }, null)).toBe('Italien');
    expect(formatOrigin(null, null)).toBeNull();
  });
});
