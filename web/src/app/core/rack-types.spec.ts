import {
  allSlots,
  barrelOuterDiameterCm,
  capacityOf,
  containsSlot,
  rackDepthCm,
  rackWidthCm,
  rowAtHeight,
  rowName,
  slotCenter,
  slotName,
} from './rack-types';

describe('rack types', () => {
  const small = { height: 6, width: 5, type: 'Barrel' as const, barrelSize: 'Small' as const };
  const large = { height: 8, width: 7, type: 'Barrel' as const, barrelSize: 'Large' as const };
  const grid = { height: 5, width: 6, type: 'Open' as const };

  it('small barrel holds 12 above and 12 below the board', () => {
    expect(capacityOf(small)).toBe(24);
    expect(capacityOf(large)).toBe(44);
    expect(allSlots(small).filter((c) => c.row <= 3).length).toBe(12);
  });

  it('knows which places exist', () => {
    expect(containsSlot(small, 1, 3)).toBe(true);
    expect(containsSlot(small, 1, 4)).toBe(false);
    expect(containsSlot(small, 3, 5)).toBe(true);
    expect(containsSlot(grid, 5, 6)).toBe(true);
    expect(containsSlot(grid, 6, 1)).toBe(false);
  });

  it('has the same outer size as the backend', () => {
    expect(barrelOuterDiameterCm('Small')).toBe(65);
    expect(barrelOuterDiameterCm('Large')).toBe(81);
    expect(rackWidthCm(small)).toBe(65);
    expect(rackDepthCm(small)).toBe(90);
    expect(rackWidthCm(grid)).toBe(72);
    expect(rackDepthCm(grid)).toBe(38);
  });

  it('names places by compartment and layer', () => {
    expect(slotName(small, 6, 2)).toBe('unten, Lage 1, Position 2');
    expect(slotName(small, 3, 1)).toBe('oben, Lage 1, Position 1');
    expect(rowName(small, 1)).toBe('oben, Lage 3');
    expect(slotName(grid, 2, 3)).toBe('Reihe 2, Spalte 3');
  });

  it('finds the row at a height', () => {
    for (let row = 1; row <= small.height; row++) {
      expect(rowAtHeight(small, slotCenter(small, row, 1).y)).toBe(row);
    }
    expect(rowAtHeight(grid, slotCenter(grid, 4, 1).y + 0.4)).toBe(4);
    expect(rowAtHeight(grid, 10)).toBeNull();
  });

  it('upper layers lie above the middle, lower ones below', () => {
    expect(slotCenter(small, 3, 1).y).toBeGreaterThan(0);
    expect(slotCenter(small, 4, 1).y).toBeLessThan(0);
  });
});
