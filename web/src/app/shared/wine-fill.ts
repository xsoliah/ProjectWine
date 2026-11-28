import { BufferGeometry, CircleGeometry, LatheGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FILL_LEVEL, WINE_WALL_SHARE } from './rack-3d-look';

/**
 * Radius of a glass outline (absolute [radius, height] pairs, from the base up to the lip) at a height, where the
 * outline crosses it on its way up. 0 when the height lies outside the outline.
 */
export function outlineRadiusAt(outline: readonly (readonly [number, number])[], height: number): number {
  for (let i = 0; i < outline.length - 1; i++) {
    const [r0, y0] = outline[i];
    const [r1, y1] = outline[i + 1];
    if (y0 <= height && height < y1) return r0 + ((r1 - r0) * (height - y0)) / (y1 - y0);
  }
  return 0;
}

/**
 * The simulated wine of a bottle: the glass outline shrunk by the glass thickness and cut at the fill level, closed
 * at the top by a flat surface (the mirror). It is centred like the glass (base at -length / 2, mouth up, +Y).
 * `outline` is the glass outline of the bottle (sparkling wine: with its punt), `length` the bottle length.
 */
export function wineGeometry(outline: readonly (readonly [number, number])[], length: number, segments = 32): BufferGeometry {
  const fill = FILL_LEVEL * length;
  const inner = (radius: number) => radius * (1 - WINE_WALL_SHARE);
  const surfaceRadius = inner(outlineRadiusAt(outline, fill));

  const profile = [
    ...outline.filter(([, y]) => y < fill).map(([r, y]) => new Vector2(inner(r), y)),
    new Vector2(surfaceRadius, fill),
  ];
  const body = new LatheGeometry(profile, segments);

  const surface = new CircleGeometry(surfaceRadius, segments);
  surface.rotateX(-Math.PI / 2); // lies flat, its normal points up
  surface.translate(0, fill, 0);

  body.translate(0, -length / 2, 0);
  surface.translate(0, -length / 2, 0);
  const merged = mergeGeometries([body, surface])!;
  body.dispose();
  surface.dispose();
  return merged;
}

/** Height (absolute, base at -length / 2) of the wine surface in the centred geometry of `wineGeometry`. */
export function wineSurfaceHeight(length: number): number {
  return FILL_LEVEL * length - length / 2;
}
