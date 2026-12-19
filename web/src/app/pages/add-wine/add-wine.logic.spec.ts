import { captureTargetFor, nameFromText, parsePurpose, watchlistWine } from './add-wine.logic';

describe('add wine flow', () => {
  it('maps each purpose to the draft target', () => {
    expect(captureTargetFor('store')).toBe('Cellar');
    expect(captureTargetFor('taste')).toBe('Tasting');
    expect(captureTargetFor('watch')).toBe('Watchlist');
  });

  it('accepts only known purposes from links', () => {
    expect(parsePurpose('store')).toBe('store');
    expect(parsePurpose('watch')).toBe('watch');
    expect(parsePurpose('drink')).toBeNull();
    expect(parsePurpose(undefined)).toBeNull();
  });

  it('cleans the typed text for the name', () => {
    expect(nameFromText('  Hauswein   rot ')).toBe('Hauswein rot');
  });
});

describe('watchlistWine', () => {
  it('builds master data without bottles', () => {
    const w = watchlistWine({ name: ' Hauswein ', producer: '  ', vintage: 2022 });
    expect(w).toMatchObject({ name: 'Hauswein', producer: null, vintage: 2022, type: 'Red', quantity: 0, bottleSizeMl: 750 });
  });
});
