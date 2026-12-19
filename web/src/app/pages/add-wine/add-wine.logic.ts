import { CaptureTarget, SaveWineRequest, WineType } from '../../core/models';

/** Why the wine was looked up: to store it, to taste it or just to remember it. */
export type Purpose = 'store' | 'taste' | 'watch';

export const PURPOSES: readonly { value: Purpose; label: string; hint: string }[] = [
  { value: 'store', label: 'Einlagern', hint: 'Flaschen in den Keller legen' },
  { value: 'taste', label: 'Verkosten', hint: 'Ins Verkostungsbuch eintragen' },
  { value: 'watch', label: 'Merken', hint: 'Auf die Merkliste setzen' },
];

/** The photo draft target for a purpose (the research starts only after the purpose is chosen). */
export function captureTargetFor(purpose: Purpose): CaptureTarget {
  return purpose === 'store' ? 'Cellar' : purpose === 'taste' ? 'Tasting' : 'Watchlist';
}

/** Query parameter `?purpose=` from links (e.g. the watchlist); anything else is ignored. */
export function parsePurpose(value: string | undefined): Purpose | null {
  return value === 'store' || value === 'taste' || value === 'watch' ? value : null;
}

/** "Weingut Muster" + "Hauswein" from a free text search: the text becomes the name. */
export function nameFromText(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

/** Master data for a wine that is only remembered (no bottles in the cellar). */
export function watchlistWine(w: {
  name: string;
  producer?: string | null;
  vintage?: number | null;
  type?: WineType | null;
  barcode?: string | null;
}): SaveWineRequest {
  return {
    barcode: w.barcode ?? null,
    name: w.name.trim(),
    producer: w.producer?.trim() || null,
    vintage: w.vintage || null,
    type: w.type ?? 'Red',
    countryId: null,
    regionId: null,
    grapes: [],
    bottleSizeMl: 750,
    quantity: 0,
    drinkFrom: null,
    drinkUntil: null,
    purchasePrice: null,
    notes: null,
  };
}
