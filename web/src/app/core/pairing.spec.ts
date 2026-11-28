import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { errorMessage } from './errors';
import { NOTHING_SUITABLE, PairingService, normalizeMeal, toSuggestionView } from './pairing';

describe('normalizeMeal', () => {
  it('trims and turns blank input into an empty string', () => {
    expect(normalizeMeal('  Lammkeule \n')).toBe('Lammkeule');
    expect(normalizeMeal('   ')).toBe('');
  });
});

describe('toSuggestionView', () => {
  it('maps reason and a link to the wine', () => {
    const view = toSuggestionView({
      items: [{ wineId: 'w1', name: 'Barolo', vintage: 2016, producer: 'Conterno', reason: 'Tannine zur Sauce.' }],
      note: null,
    });

    expect(view.emptyNote).toBeNull();
    expect(view.rows).toEqual([
      { id: 'w1', title: 'Barolo 2016', producer: 'Conterno', reason: 'Tannine zur Sauce.', link: ['/wines', 'w1'] },
    ]);
  });

  it('leaves the year out when the wine has no vintage', () => {
    const view = toSuggestionView({
      items: [{ wineId: 'w2', name: 'Hauswein', vintage: null, producer: null, reason: 'Unkompliziert.' }],
      note: null,
    });
    expect(view.rows[0].title).toBe('Hauswein');
  });

  it('uses the server note for an empty list', () => {
    expect(toSuggestionView({ items: [], note: 'Dein Keller ist leer.' })).toEqual({
      rows: [],
      emptyNote: 'Dein Keller ist leer.',
    });
  });

  it('falls back to a default note for an empty list without one', () => {
    expect(toSuggestionView({ items: [], note: null }).emptyNote).toBe(NOTHING_SUITABLE);
    expect(toSuggestionView({ items: [], note: '  ' }).emptyNote).toBe(NOTHING_SUITABLE);
  });
});

describe('PairingService', () => {
  let service: PairingService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(PairingService);
    http = TestBed.inject(HttpTestingController);
  });

  it('asks for the status only once per session', async () => {
    const first = service.available();
    http.expectOne('/api/food-pairing/status').flush({ available: true });
    expect(await first).toBe(true);

    expect(await service.available()).toBe(true);
    http.expectNone('/api/food-pairing/status');
  });

  it('asks again after a failed status request', async () => {
    const failed = service.available();
    http.expectOne('/api/food-pairing/status').flush('x', { status: 500, statusText: 'Server Error' });
    await expect(failed).rejects.toBeInstanceOf(HttpErrorResponse);

    const retry = service.available();
    http.expectOne('/api/food-pairing/status').flush({ available: false });
    expect(await retry).toBe(false);
  });

  it('sends the meal in the body of the wine search', async () => {
    const result = service.wineForMeal('Lammkeule');
    const request = http.expectOne('/api/food-pairings/wine-for-meal');
    expect(request.request.body).toEqual({ meal: 'Lammkeule' });
    request.flush({ items: [], note: null });
    expect(await result).toEqual({ items: [], note: null });
  });

  it('shows the server message of a failed request', async () => {
    const result = service.dishesForWine('w1');
    http.expectOne('/api/wines/w1/food-pairings').flush(
      { detail: 'Der KI-Dienst ist nicht erreichbar.' },
      { status: 502, statusText: 'Bad Gateway' },
    );
    await result.catch((error: unknown) => expect(errorMessage(error)).toBe('Der KI-Dienst ist nicht erreichbar.'));
  });
});
