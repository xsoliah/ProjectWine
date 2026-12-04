import { describe, expect, it } from 'vitest';
import { catalogActionLabel, catalogSubtitle, shouldSearchCatalog } from './catalog';
import { CatalogWine } from './models';

function wine(overrides: Partial<CatalogWine> = {}): CatalogWine {
  return {
    id: 'c1', barcode: null, name: 'Sassicaia', producer: 'Tenuta San Guido', vintage: 2021, type: 'Red',
    country: { id: 'i', name: 'Italien' }, region: { id: 't', name: 'Toskana' }, grapes: [], bottleSizeMl: 750,
    bottleForm: null, drinkFrom: null, drinkUntil: null, labelImageId: null, ownWineId: null, ownQuantity: 0, score: 1,
    ...overrides,
  } as CatalogWine;
}

describe('catalog', () => {
  it('searches only from three characters on', () => {
    expect(shouldSearchCatalog('sa')).toBe(false);
    expect(shouldSearchCatalog('  sas ')).toBe(true);
  });

  it('describes producer, vintage and origin', () => {
    expect(catalogSubtitle(wine())).toBe('Tenuta San Guido · 2021 · Italien, Toskana');
  });

  it('shows a bottle size other than 0.75 l', () => {
    expect(catalogSubtitle(wine({ bottleSizeMl: 1500, producer: null, vintage: null, country: null, region: null }))).toBe('1,5 l');
  });

  it('offers to add bottles for an own wine and to take over a foreign one', () => {
    expect(catalogActionLabel(wine())).toBe('In den Keller übernehmen');
    expect(catalogActionLabel(wine({ ownWineId: 'w1', ownQuantity: 2 }))).toBe('Flaschen hinzufügen');
  });
});
