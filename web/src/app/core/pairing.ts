import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

// ----- API shapes (see PairingDtos.cs) -----

export interface PairingStatus {
  available: boolean;
}

export interface DishSuggestion {
  title: string;
  reason: string;
}

export interface DishSuggestions {
  items: DishSuggestion[];
}

export interface WineSuggestion {
  wineId: string;
  name: string;
  vintage: number | null;
  producer: string | null;
  reason: string;
}

export interface WineSuggestions {
  items: WineSuggestion[];
  /** Explains an empty list (empty cellar, nothing suitable). */
  note: string | null;
}

// ----- Pure helpers (tested in pairing.spec.ts) -----

export const MAX_MEAL_LENGTH = 300;

/** The meal as it is sent: trimmed; an empty result means "do not send". */
export function normalizeMeal(text: string): string {
  return text.trim();
}

/** One row of the wine search result: display title, reason and the link into the cellar. */
export interface WineSuggestionRow {
  id: string;
  title: string;
  producer: string | null;
  reason: string;
  link: string[];
}

export interface WineSuggestionView {
  rows: WineSuggestionRow[];
  /** Shown when there is nothing to list; null when the list has entries. */
  emptyNote: string | null;
}

export const NOTHING_SUITABLE = 'Im Keller wurde kein gut passender Wein gefunden.';

export function toSuggestionView(result: WineSuggestions): WineSuggestionView {
  const rows = result.items.map((item) => ({
    id: item.wineId,
    title: item.vintage === null ? item.name : `${item.name} ${item.vintage}`,
    producer: item.producer,
    reason: item.reason,
    link: ['/wines', item.wineId],
  }));
  return { rows, emptyNote: rows.length > 0 ? null : (result.note?.trim() || NOTHING_SUITABLE) };
}

// ----- Calls -----

/** Food pairing: dishes for a wine and wines for a meal. Nothing is stored on either side. */
@Injectable({ providedIn: 'root' })
export class PairingService {
  private readonly http = inject(HttpClient);
  private statusRequest: Promise<boolean> | null = null;

  /** Whether the server has an AI key; asked once per session (a failed request is asked again next time). */
  available(): Promise<boolean> {
    this.statusRequest ??= firstValueFrom(this.http.get<PairingStatus>('/api/food-pairing/status')).then(
      (status) => status.available,
      (error: unknown) => {
        this.statusRequest = null;
        throw error;
      },
    );
    return this.statusRequest;
  }

  dishesForWine(wineId: string): Promise<DishSuggestions> {
    return firstValueFrom(this.http.post<DishSuggestions>(`/api/wines/${wineId}/food-pairings`, {}));
  }

  wineForMeal(meal: string): Promise<WineSuggestions> {
    return firstValueFrom(this.http.post<WineSuggestions>('/api/food-pairings/wine-for-meal', { meal }));
  }
}
