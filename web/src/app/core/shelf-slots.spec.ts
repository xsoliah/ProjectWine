import { RackOccupancy, describeSlots, nextFreeSlot, retryDelayMs, slotKey, slotState, slotsFor } from './shelf-slots';

const rack = { height: 3, width: 4 };
const occ = (occupied: string[] = [], photos: string[] = []): RackOccupancy => ({
  occupied: new Set(occupied),
  photos: new Set(photos),
});

describe('slotState', () => {
  it('tells free, occupied and photographed slots apart', () => {
    const o = occ([slotKey(1, 1)], [slotKey(1, 2)]);
    expect(slotState(o, 1, 1)).toBe('occupied');
    expect(slotState(o, 1, 2)).toBe('photo');
    expect(slotState(o, 1, 3)).toBe('free');
  });
});

describe('slotsFor', () => {
  it('takes the chosen slot and the following free ones of the row', () => {
    expect(slotsFor(rack, occ(), { row: 1, column: 1 }, 3)).toEqual([
      { row: 1, column: 1 }, { row: 1, column: 2 }, { row: 1, column: 3 },
    ]);
  });

  it('skips taken slots and stops at the end of the row', () => {
    expect(slotsFor(rack, occ([slotKey(2, 3)]), { row: 2, column: 2 }, 3)).toEqual([
      { row: 2, column: 2 }, { row: 2, column: 4 },
    ]);
  });
});

describe('nextFreeSlot', () => {
  it('suggests the next free slot after the last capture', () => {
    expect(nextFreeSlot(rack, occ([], [slotKey(2, 3)]), { row: 2, column: 3 })).toEqual({ row: 2, column: 4 });
  });

  it('wraps into the next row and skips occupied slots', () => {
    expect(nextFreeSlot(rack, occ([slotKey(3, 1)]), { row: 2, column: 4 })).toEqual({ row: 3, column: 2 });
  });

  it('returns null when the rack is full', () => {
    const all = [] as string[];
    for (let r = 1; r <= 3; r++) for (let c = 1; c <= 4; c++) all.push(slotKey(r, c));
    expect(nextFreeSlot(rack, occ(all), null)).toBeNull();
  });
});

describe('describeSlots', () => {
  it('names one slot, a run and a gap', () => {
    expect(describeSlots([{ row: 2, column: 3 }])).toBe('Reihe 2, Spalte 3');
    expect(describeSlots([{ row: 2, column: 3 }, { row: 2, column: 4 }])).toBe('Reihe 2, Spalten 3–4');
    expect(describeSlots([{ row: 2, column: 3 }, { row: 2, column: 5 }])).toBe('Reihe 2, Spalten 3, 5');
  });
});

describe('retryDelayMs', () => {
  it('doubles up to five minutes', () => {
    expect(retryDelayMs(1)).toBe(1000);
    expect(retryDelayMs(3)).toBe(4000);
    expect(retryDelayMs(30)).toBe(300_000);
  });
});
