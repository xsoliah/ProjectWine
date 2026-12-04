import { describe, expect, it } from 'vitest';
import { CaptureDetail, TastingSuggestion } from './models';
import {
  alcoholText,
  captureOrigins,
  captureToTastingInitial,
  fromLocalInput,
  grapeText,
  lookupToSuggestion,
  parseAlcohol,
  SUGGESTION_SOURCE_LABELS,
  suggestionLabel,
  suggestionToInitial,
  toLocalInput,
} from './tasting';

describe('parseAlcohol', () => {
  it('accepts comma and point and rounds to one decimal', () => {
    expect(parseAlcohol('13,5')).toBe(13.5);
    expect(parseAlcohol('13.5 %')).toBe(13.5);
    expect(parseAlcohol('12,25')).toBe(12.3);
    expect(parseAlcohol('0')).toBe(0);
  });

  it('treats empty text as no value', () => {
    expect(parseAlcohol('')).toBeNull();
    expect(parseAlcohol('  ')).toBeNull();
  });

  it('rejects text and values outside 0 to 25', () => {
    expect(parseAlcohol('viel')).toBe('invalid');
    expect(parseAlcohol('40')).toBe('invalid');
    expect(parseAlcohol('25,1')).toBe('invalid');
    expect(parseAlcohol('-1')).toBe('invalid');
  });

  it('formats with a German decimal comma', () => {
    expect(alcoholText(13.5)).toBe('13,5');
    expect(alcoholText(null)).toBe('');
  });
});

describe('local date and time', () => {
  it('round-trips a datetime-local value through a UTC instant', () => {
    const iso = fromLocalInput('2026-11-28T19:30');
    expect(iso).not.toBeNull();
    expect(toLocalInput(iso!)).toBe('2026-11-28T19:30');
  });

  it('gives null for empty or invalid input', () => {
    expect(fromLocalInput('')).toBeNull();
    expect(fromLocalInput('kein Datum')).toBeNull();
  });
});

const suggestion: TastingSuggestion = {
  producer: 'Weingut Prager',
  name: 'Smaragd',
  vintage: 2022,
  alcoholPercent: 13.5,
  type: 'White',
  grapes: [{ id: 'g1', name: 'Grüner Veltliner', percent: 100 }],
  source: 'Tasting',
  score: 0.9,
};

describe('grapeText', () => {
  it('shows the share only when it is known', () => {
    expect(grapeText([{ name: 'Blaufränkisch', percent: 60 }, { name: 'St. Laurent', percent: null }])).toBe('Blaufränkisch 60 %, St. Laurent');
    expect(grapeText([])).toBe('');
  });
});

describe('suggestions', () => {
  it('labels a suggestion with name, producer and vintage', () => {
    expect(suggestionLabel(suggestion)).toBe('Smaragd · Weingut Prager · 2022');
    expect(suggestionLabel({ ...suggestion, producer: null, vintage: null })).toBe('Smaragd');
  });

  it('prefills the form', () => {
    expect(suggestionToInitial(suggestion)).toEqual({
      producer: 'Weingut Prager',
      name: 'Smaragd',
      vintage: 2022,
      alcohol: '13,5',
      type: 'White',
      grapes: [{ name: 'Grüner Veltliner', percent: 100 }],
      catalogWineId: null,
    });
  });

  it('keeps the link to the catalog wine', () => {
    expect(suggestionToInitial({ ...suggestion, source: 'Catalog', catalogWineId: 'c1' }).catalogWineId).toBe('c1');
    expect(SUGGESTION_SOURCE_LABELS.Catalog).toBe('Weinkatalog');
  });
});

describe('AI search result', () => {
  it('is shown and applied like a local suggestion', () => {
    const s = lookupToSuggestion({
      producer: 'Gesellmann',
      name: 'Bela Rex',
      vintage: null,
      alcoholPercent: 14,
      type: 'Red',
      grapes: [{ name: 'Blaufränkisch', percent: 60 }, { name: 'Zweigelt', percent: null }],
      summary: 'Cuvée aus dem Burgenland.',
    });
    expect(s.source).toBe('Web');
    expect(suggestionLabel(s)).toBe('Bela Rex · Gesellmann');
    expect(suggestionToInitial(s)).toMatchObject({
      producer: 'Gesellmann',
      name: 'Bela Rex',
      alcohol: '14',
      grapes: [{ name: 'Blaufränkisch', percent: 60 }, { name: 'Zweigelt', percent: null }],
    });
  });
});

describe('photo draft', () => {
  const draft = {
    producer: { value: 'Tenuta San Guido', source: 'Label' },
    name: { value: 'Sassicaia', source: 'Label' },
    vintage: { value: 2021, source: 'Label' },
    alcoholPercent: { value: 13.5, source: 'Label' },
    type: { value: 'Red', source: 'Web' },
    grapes: [{ name: 'Cabernet Sauvignon', percent: null, source: 'Web', grapeId: null }],
  } as unknown as CaptureDetail;

  it('prefills the form from the recognised values', () => {
    const initial = captureToTastingInitial(draft);
    expect(initial).toMatchObject({ producer: 'Tenuta San Guido', name: 'Sassicaia', vintage: 2021, alcohol: '13,5', type: 'Red' });
    expect(initial.grapes).toEqual([{ name: 'Cabernet Sauvignon', percent: null }]);
  });

  it('tells which values came from the label and which from the web', () => {
    expect(captureOrigins(draft)).toEqual({
      label: ['Weingut', 'Bezeichnung', 'Jahrgang', 'Alkohol'],
      web: ['Weinart', 'Rebsorten'],
    });
  });

  it('leaves unknown values empty', () => {
    const empty = { grapes: [] } as unknown as CaptureDetail;
    expect(captureToTastingInitial(empty)).toMatchObject({ producer: '', name: '', vintage: null, alcohol: '', type: null });
  });
});
