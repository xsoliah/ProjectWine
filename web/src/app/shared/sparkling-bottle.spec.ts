import { describe, expect, it } from 'vitest';
import { BOTTLE_LENGTH, labelFrame, smoothWall, standardShape, wallPoints } from '../core/bottle';
import {
  CAGE_RING,
  CORK_BOTTOM,
  FOIL_END,
  PLATE_HEIGHT,
  corkProfile,
  hasSparklingModel,
  sparklingGlassPoints,
  sparklingParts,
} from './sparkling-bottle';
import { wineGeometry, wineSurfaceHeight } from './wine-fill';

const shape = standardShape('Sparkling', 'Champagne');

function box(geometry: { boundingBox: { min: { y: number }; max: { y: number } } | null; computeBoundingBox(): void }) {
  geometry.computeBoundingBox();
  return geometry.boundingBox!;
}

describe('sparkling bottle model', () => {
  it('is used for the Champagne form only', () => {
    expect(hasSparklingModel('Champagne')).toBe(true);
    expect(['Bordeaux', 'Burgundy', 'Flute'].some((form) => hasSparklingModel(form as 'Bordeaux'))).toBe(false);
  });

  it('has a punt: the glass starts in a dent above the base and closes on the axis', () => {
    const points = sparklingGlassPoints(wallPoints(shape, BOTTLE_LENGTH), BOTTLE_LENGTH);
    expect(points[0][0]).toBe(0);
    expect(points[0][1]).toBeGreaterThan(0.1);
    // The dent rises towards the middle, the standing ring is the lowest point.
    expect(Math.min(...points.map(([, y]) => y))).toBe(0);
    expect(points[points.length - 1][0]).toBe(0);
  });

  it('keeps the standard wall of the form after the punt', () => {
    const wall = wallPoints(shape, BOTTLE_LENGTH);
    const points = sparklingGlassPoints(wall, BOTTLE_LENGTH);
    expect(points.slice(4, 4 + wall.length)).toEqual(wall);
  });

  it('puts foil, cage and cork on the neck in that order', () => {
    const parts = sparklingParts(shape, BOTTLE_LENGTH);
    const half = BOTTLE_LENGTH / 2;
    const foil = box(parts.foil);
    expect(foil.max.y).toBeCloseTo(FOIL_END * BOTTLE_LENGTH - half, 1);
    const wire = box(parts.wire);
    expect(wire.min.y).toBeLessThan(CAGE_RING * BOTTLE_LENGTH - half);
    expect(wire.max.y).toBeGreaterThan(PLATE_HEIGHT * BOTTLE_LENGTH - half);
    const cork = box(parts.cork);
    expect(cork.min.y).toBeCloseTo(CORK_BOTTOM * BOTTLE_LENGTH - half, 3);
    expect(cork.max.y).toBeGreaterThan(BOTTLE_LENGTH / 2);
  });

  it('shapes the cork head like a mushroom: wider head over a narrower stem, rounded top', () => {
    const points = corkProfile(1, 1);
    const widest = Math.max(...points.map(([r]) => r));
    expect(widest).toBeCloseTo(1, 5);
    expect(points[1][0]).toBeLessThan(widest * 0.85); // stem
    const top = points.slice(-3);
    expect(top[0][0]).toBeGreaterThan(top[1][0]);
    expect(top[1][0]).toBeGreaterThan(top[2][0]); // radius shrinks towards the crown
    expect(top[2][1]).toBeGreaterThan(top[0][1]);
    expect(points[points.length - 1][1]).toBeCloseTo(1, 5);
    expect(points[points.length - 1][0]).toBeLessThan(0.01); // closed on the axis
  });

  it('lets the foil sit just over the rounded neck (never inside the glass)', () => {
    const glass = smoothWall(wallPoints(shape, BOTTLE_LENGTH));
    const half = BOTTLE_LENGTH / 2;
    const foil = sparklingParts(shape, BOTTLE_LENGTH).foil.getAttribute('position');
    for (let i = 0; i < foil.count; i++) {
      const y = foil.getY(i) + half;
      if (y < 0.78 * BOTTLE_LENGTH || y > 0.94 * BOTTLE_LENGTH) continue;
      const above = glass.find(([, gy]) => gy >= y)!;
      expect(Math.hypot(foil.getX(i), foil.getZ(i))).toBeGreaterThanOrEqual(above[0] * 0.97);
    }
  });

  it('keeps the foil and the cage away from the label', () => {
    const labelTop = labelFrame(shape, BOTTLE_LENGTH).top - BOTTLE_LENGTH / 2;
    const parts = sparklingParts(shape, BOTTLE_LENGTH);
    expect(box(parts.foil).min.y).toBeGreaterThan(labelTop);
    expect(box(parts.wire).min.y).toBeGreaterThan(labelTop);
  });
});

describe('sparkling wine in the bottle', () => {
  it('fills the punt-shaped glass with wine up to the same level as the other bottles', () => {
    const glass = sparklingGlassPoints(wallPoints(shape, BOTTLE_LENGTH), BOTTLE_LENGTH);
    const wine = wineGeometry(glass, BOTTLE_LENGTH, 24);
    const bounds = box(wine);
    expect(bounds.max.y).toBeCloseTo(wineSurfaceHeight(BOTTLE_LENGTH), 5);
    // Inside the bottle from its base up; the punt keeps the wine from reaching the axis of the dent.
    expect(bounds.min.y).toBeGreaterThanOrEqual(-BOTTLE_LENGTH / 2 - 1e-6);
    wine.dispose();
  });
});
