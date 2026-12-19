import { ShelfSlot } from './models';
import { RackShape, rowWidth } from './rack-types';

/** What a slot looks like in the quick capture: free, a bottle lies there, or a label photo is waiting for it. */
export type ShelfSlotState = 'free' | 'occupied' | 'photo';

export const slotKey = (row: number, column: number): string => `${row}:${column}`;

/** Occupied slots and slots with an open shelf photo (local or on the server) of one rack. */
export interface RackOccupancy {
  occupied: ReadonlySet<string>;
  photos: ReadonlySet<string>;
}

export function slotState(occupancy: RackOccupancy, row: number, column: number): ShelfSlotState {
  const key = slotKey(row, column);
  if (occupancy.occupied.has(key)) return 'occupied';
  if (occupancy.photos.has(key)) return 'photo';
  return 'free';
}

/** All slots of a rack in reading order (row 1 first, left to right). */
export function allSlots(rack: RackShape): ShelfSlot[] {
  const slots: ShelfSlot[] = [];
  for (let row = 1; row <= (rack.height ?? 0); row++)
    for (let column = 1; column <= rowWidth(rack, row); column++) slots.push({ row, column });
  return slots;
}

/**
 * Slots for `count` bottles starting at the chosen slot: the chosen one (even when taken - the user was warned)
 * and the following free slots of the same row. May return fewer when the row runs out.
 */
export function slotsFor(rack: RackShape, occupancy: RackOccupancy, start: ShelfSlot, count: number): ShelfSlot[] {
  const result: ShelfSlot[] = [start];
  for (let column = start.column + 1; column <= rowWidth(rack, start.row) && result.length < count; column++)
    if (slotState(occupancy, start.row, column) === 'free') result.push({ row: start.row, column });
  return result;
}

/** The first free slot after the given ones (reading order, same rack); null when the rack has none left. */
export function nextFreeSlot(rack: RackShape, occupancy: RackOccupancy, after: ShelfSlot | null): ShelfSlot | null {
  const slots = allSlots(rack);
  const startIndex = after ? slots.findIndex((s) => s.row === after.row && s.column === after.column) + 1 : 0;
  for (const s of [...slots.slice(startIndex), ...slots.slice(0, startIndex)])
    if (slotState(occupancy, s.row, s.column) === 'free') return s;
  return null;
}

/** "Reihe 2, Spalte 3" or "Reihe 2, Spalten 3–4" / "Reihe 2, Spalten 3, 5". */
export function describeSlots(slots: readonly ShelfSlot[]): string {
  if (slots.length === 0) return 'ohne Fach';
  const rows = [...new Set(slots.map((s) => s.row))];
  if (rows.length > 1) return slots.map((s) => `R${s.row} S${s.column}`).join(', ');
  const columns = slots.map((s) => s.column).sort((a, b) => a - b);
  if (columns.length === 1) return `Reihe ${rows[0]}, Spalte ${columns[0]}`;
  const consecutive = columns.every((c, i) => i === 0 || c === columns[i - 1] + 1);
  return `Reihe ${rows[0]}, Spalten ${consecutive ? `${columns[0]}–${columns[columns.length - 1]}` : columns.join(', ')}`;
}

/** Wait before the n-th retry of an upload (1 s, 2 s, 4 s … at most 5 minutes). */
export function retryDelayMs(attempt: number): number {
  return Math.min(5 * 60_000, 1000 * 2 ** Math.max(0, attempt - 1));
}

/** "19.12.26, 22:40" in local time. */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });
}
