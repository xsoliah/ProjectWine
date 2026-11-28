import { describe, expect, it } from 'vitest';
import { BOTTLE_FORM_SPECS, BOTTLE_LENGTH, lathePoints, smoothWall } from '../core/bottle';
import { BottleForm } from '../core/models';
import { FILL_LEVEL, WINE_WALL_SHARE } from './rack-3d-look';
import { hasSparklingModel, sparklingGlassPoints } from './sparkling-bottle';
import { outlineRadiusAt, wineGeometry, wineSurfaceHeight } from './wine-fill';

const FORMS: BottleForm[] = ['Bordeaux', 'Burgundy', 'Champagne', 'Port', 'Bocksbeutel', 'Flute'];

/** The glass outline of a form, as the bottle views draw it (sparkling wine with its punt). */
function glassOf(form: BottleForm): [number, number][] {
  const wall = smoothWall(BOTTLE_FORM_SPECS[form].wall);
  return hasSparklingModel(form) ? sparklingGlassPoints(wall, BOTTLE_LENGTH) : lathePoints(wall);
}

function positions(geometry: ReturnType<typeof wineGeometry>): [number, number, number][] {
  const attribute = geometry.getAttribute('position');
  return Array.from({ length: attribute.count }, (_, i) => [attribute.getX(i), attribute.getY(i), attribute.getZ(i)]);
}

describe('outline radius', () => {
  it('interpolates between the outline points and is 0 outside the outline', () => {
    const outline: [number, number][] = [[0, 0], [1, 1], [0.5, 2]];
    expect(outlineRadiusAt(outline, 0.5)).toBeCloseTo(0.5);
    expect(outlineRadiusAt(outline, 1.5)).toBeCloseTo(0.75);
    expect(outlineRadiusAt(outline, 5)).toBe(0);
  });
});

describe('simulated wine geometry', () => {
  it.each(FORMS)('fills a %s bottle to the same level, with its surface at that height', (form) => {
    const outline = glassOf(form);
    const geometry = wineGeometry(outline, BOTTLE_LENGTH, 24);
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.max.y).toBeCloseTo(wineSurfaceHeight(BOTTLE_LENGTH), 5);
    expect(geometry.boundingBox!.min.y).toBeGreaterThanOrEqual(-BOTTLE_LENGTH / 2 - 1e-6);
    geometry.dispose();
  });

  it.each(FORMS)('keeps the wine in the shoulder of a %s bottle, below the neck', (form) => {
    const fill = FILL_LEVEL * BOTTLE_LENGTH;
    const outline = glassOf(form);
    const widest = Math.max(...outline.map(([r]) => r));
    expect(outlineRadiusAt(outline, fill)).toBeLessThan(widest * 0.95); // narrower than the body: in the shoulder
    expect(outlineRadiusAt(outline, fill)).toBeGreaterThan(0.1);
  });

  it.each(FORMS)('has a flat surface on the fill level with the inner radius of the glass (%s)', (form) => {
    const outline = glassOf(form);
    const geometry = wineGeometry(outline, BOTTLE_LENGTH, 24);
    const top = wineSurfaceHeight(BOTTLE_LENGTH);
    const surface = positions(geometry).filter(([, y]) => Math.abs(y - top) < 1e-6);
    expect(surface.length).toBeGreaterThan(3);
    const radius = Math.max(...surface.map(([x, , z]) => Math.hypot(x, z)));
    const glassRadius = outlineRadiusAt(outline, FILL_LEVEL * BOTTLE_LENGTH);
    expect(radius).toBeCloseTo(glassRadius * (1 - WINE_WALL_SHARE), 3);
    geometry.dispose();
  });

  it('keeps the wine body within the glass (every vertex inside the outline)', () => {
    const outline = glassOf('Bordeaux');
    const geometry = wineGeometry(outline, BOTTLE_LENGTH, 24);
    for (const [x, y, z] of positions(geometry)) {
      const height = y + BOTTLE_LENGTH / 2;
      if (height < 0.2 || height > FILL_LEVEL * BOTTLE_LENGTH - 1e-6) continue;
      const glassRadius = outlineRadiusAt(outline, height);
      expect(Math.hypot(x, z)).toBeLessThanOrEqual(glassRadius + 1e-6);
    }
    geometry.dispose();
  });
});
