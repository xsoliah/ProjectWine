import { BottleForm, BottleLabelPlacement, BottleShape, LabelPoint, WineType } from './models';

/** One rack slot is 1 unit wide; a Bordeaux bottle is about 4 times as long as it is wide. */
export const BOTTLE_LENGTH = 2.9;
export const BOTTLE_RADIUS = 0.36;

type Wall = readonly (readonly [number, number])[];

/**
 * Outer wall of a Bordeaux bottle as [radius, height] pairs in rack units (from the edge of the base to the lip):
 * straight body, high pronounced shoulders, short neck. The same bottle the server uses as "Standardflasche".
 */
export const STANDARD_WALL: Wall = [
  [0.33, 0], [0.36, 0.03], [0.36, 1.85], [0.345, 1.98], [0.29, 2.1], [0.2, 2.19], [0.14, 2.26],
  [0.12, 2.36], [0.12, 2.78], [0.135, 2.8], [0.135, 2.88], [0.1, 2.9],
];

export interface FormSpec {
  /** Wall as [radius, height] pairs in rack units (same numbers as the server). */
  wall: Wall;
  /** Height (0..1) from which the foil capsule covers the neck. */
  capsuleStart: number;
}

/** The bottle forms: own wall and foil. Sparkling wine has a long foil over a conical neck. */
export const BOTTLE_FORM_SPECS: Record<BottleForm, FormSpec> = {
  Bordeaux: { wall: STANDARD_WALL, capsuleStart: 0.835 },
  Burgundy: {
    wall: [
      [0.34, 0], [0.37, 0.03], [0.37, 1.5], [0.355, 1.66], [0.31, 1.85], [0.23, 2.05], [0.165, 2.2],
      [0.135, 2.32], [0.125, 2.5], [0.12, 2.78], [0.135, 2.8], [0.135, 2.88], [0.1, 2.9],
    ],
    capsuleStart: 0.82,
  },
  Champagne: {
    wall: [
      [0.38, 0], [0.42, 0.04], [0.42, 1.45], [0.405, 1.6], [0.36, 1.78], [0.29, 1.98], [0.215, 2.18],
      [0.165, 2.36], [0.14, 2.5], [0.13, 2.64], [0.133, 2.72], [0.148, 2.76], [0.148, 2.86], [0.115, 2.9],
    ],
    capsuleStart: 0.76,
  },
  Port: {
    wall: [
      [0.34, 0], [0.37, 0.03], [0.37, 1.7], [0.355, 1.82], [0.28, 1.98], [0.19, 2.1], [0.145, 2.2],
      [0.14, 2.4], [0.17, 2.5], [0.165, 2.58], [0.13, 2.66], [0.12, 2.72], [0.135, 2.76], [0.135, 2.88], [0.1, 2.9],
    ],
    capsuleStart: 0.85,
  },
  Bocksbeutel: {
    wall: [
      [0.3, 0], [0.36, 0.06], [0.42, 0.4], [0.43, 0.9], [0.42, 1.4], [0.36, 1.85], [0.25, 2.1], [0.17, 2.3],
      [0.12, 2.45], [0.115, 2.7], [0.13, 2.74], [0.13, 2.88], [0.095, 2.9],
    ],
    capsuleStart: 0.84,
  },
  Flute: {
    wall: [
      [0.28, 0], [0.31, 0.03], [0.31, 1.65], [0.295, 1.8], [0.23, 2.0], [0.15, 2.2], [0.11, 2.35],
      [0.1, 2.5], [0.1, 2.76], [0.115, 2.78], [0.115, 2.88], [0.085, 2.9],
    ],
    capsuleStart: 0.83,
  },
};

/** The chosen form; without one sparkling wine uses Champagne, white wine Burgundy, everything else Bordeaux. */
export function resolveForm(form: BottleForm | null | undefined, type: WineType | null | undefined): BottleForm {
  return form ?? (type === 'Sparkling' ? 'Champagne' : type === 'White' ? 'Burgundy' : 'Bordeaux');
}

/** Widest radius of a form's wall in rack units. */
export function formBodyRadius(form: BottleForm): number {
  return Math.max(...BOTTLE_FORM_SPECS[form].wall.map(([r]) => r));
}

/** Foil over the neck as a (slightly tapering) cylinder: heights as a share of the bottle length. */
export function capsuleDimensions(shape: BottleShape, form: BottleForm): { start: number; top: number; bottomRadius: number; topRadius: number } {
  const start = BOTTLE_FORM_SPECS[form].capsuleStart;
  const top = 0.99;
  return { start, top, bottomRadius: radiusAt(shape, start) * 1.06, topRadius: radiusAt(shape, top - 0.03) * 1.06 };
}

/**
 * Slopes of a monotone cubic through the points (Fritsch-Butland): no overshoot between the points, and a flat
 * tangent at every local extreme (so a bulge stays round instead of swinging out).
 */
function monotoneSlopes(xs: readonly number[], ys: readonly number[]): number[] {
  const n = xs.length;
  const h = xs.slice(1).map((x, i) => x - xs[i]);
  const d = h.map((hi, i) => (ys[i + 1] - ys[i]) / hi);
  const m = new Array<number>(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    m[i] =
      d[i - 1] * d[i] <= 0
        ? 0
        : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  }
  return m;
}

/** Hermite value between point i and i + 1 at t (0..1). */
function hermite(xs: readonly number[], ys: readonly number[], m: readonly number[], i: number, t: number): number {
  const h = xs[i + 1] - xs[i];
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]
  );
}

/** Whether the heights ascend strictly (otherwise a wall cannot be smoothed and is used as it is). */
function ascending(wall: Wall): boolean {
  return wall.length >= 2 && wall.every((p, i) => i === 0 || p[1] > wall[i - 1][1]);
}

/**
 * Rounds a wall: a monotone cubic through the points of [radius, height], sampled finely (about `samples` points in
 * all, every original point included). The bottle then has no kinks between its points, e.g. a round neck instead of a cone.
 */
export function smoothWall(wall: Wall, samples = 56): [number, number][] {
  if (!ascending(wall)) return wall.map(([r, y]) => [r, y]);
  const ys = wall.map((p) => p[0]);
  const xs = wall.map((p) => p[1]);
  const m = monotoneSlopes(xs, ys);
  const span = xs[xs.length - 1] - xs[0];
  const out: [number, number][] = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const steps = Math.max(1, Math.round(((xs[i + 1] - xs[i]) / span) * samples));
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      out.push([hermite(xs, ys, m, i, t), xs[i] + (xs[i + 1] - xs[i]) * t]);
    }
  }
  out.push([ys[ys.length - 1], xs[xs.length - 1]]);
  return out;
}

/** Radius of the rounded wall at a height (0..1), as a share of the bottle length; the smooth counterpart of `radiusAt`. */
export function smoothRadiusAt(shape: BottleShape, height: number): number {
  const p = shape.profile;
  const xs = p.map((q) => q.height);
  if (p.length < 2 || !xs.every((x, i) => i === 0 || x > xs[i - 1])) return radiusAt(shape, height);
  if (height <= xs[0]) return p[0].radius;
  if (height >= xs[xs.length - 1]) return p[p.length - 1].radius;
  const ys = p.map((q) => q.radius);
  const m = monotoneSlopes(xs, ys);
  let i = 0;
  while (xs[i + 1] < height) i++;
  return hermite(xs, ys, m, i, (height - xs[i]) / (xs[i + 1] - xs[i]));
}

/** Closes a wall profile on the axis (bottom and mouth) so a lathe makes a solid bottle. */
export function lathePoints(wall: readonly (readonly [number, number])[]): [number, number][] {
  const first = wall[0];
  const last = wall[wall.length - 1];
  return [[0, first[1]], ...wall.map(([r, y]) => [r, y] as [number, number]), [0, last[1]]];
}

/** The standard bottle for a wine type and bottle form (same numbers as the server); automatic when the form is null. */
export function standardShape(type: WineType | null | undefined, form?: BottleForm | null): BottleShape {
  return {
    profile: BOTTLE_FORM_SPECS[resolveForm(form, type)].wall.map(([r, y]) => ({
      height: round(y / BOTTLE_LENGTH),
      radius: round(r / BOTTLE_LENGTH),
    })),
    label: { top: 0.5, bottom: 0.155, widthFraction: 0.96, centerAngle: 0 },
    outline: null,
    needsReview: false,
  };
}

/**
 * The shape to draw: the measured bottle, otherwise the standard bottle of the wine type and form.
 * A stored shape without an outline was never measured (the server saved the standard bottle of that time as a
 * fallback, e.g. a Bordeaux profile for a sparkling wine): its profile is replaced by today's standard, its label kept.
 */
export function effectiveShape(
  shape: BottleShape | null | undefined,
  type: WineType | null | undefined,
  form?: BottleForm | null,
): BottleShape {
  if (!shape || shape.profile.length < 2) return standardShape(type, form);
  if (!shape.outline) return { ...standardShape(type, form), label: shape.label, needsReview: shape.needsReview };
  return shape;
}

/** Wall of a shape as [radius, height] pairs for a bottle of the given length. */
export function wallPoints(shape: BottleShape, length: number): [number, number][] {
  return shape.profile.map((p) => [p.radius * length, p.height * length]);
}

/** Radius of the wall at a height (0..1), as a share of the bottle length; linearly interpolated. */
export function radiusAt(shape: BottleShape, height: number): number {
  const p = shape.profile;
  if (height <= p[0].height) return p[0].radius;
  for (let i = 1; i < p.length; i++) {
    if (height > p[i].height) continue;
    const span = p[i].height - p[i - 1].height;
    const t = span <= 0 ? 0 : (height - p[i - 1].height) / span;
    return p[i - 1].radius + (p[i].radius - p[i - 1].radius) * t;
  }
  return p[p.length - 1].radius;
}

/** The label may not overlap itself: a little less than the full circumference. */
export const MAX_LABEL_ARC = 2 * Math.PI * 0.995;

/** Turn angle (radians) the label covers around the bottle: width share of the diameter times two, limited to the circumference. */
export function labelArc(label: BottleLabelPlacement): number {
  return Math.min(MAX_LABEL_ARC, Math.max(0, 2 * label.widthFraction));
}

export interface LabelFrame {
  /** Heights from the bottom of the bottle (same unit as `length`). */
  bottom: number;
  top: number;
  height: number;
  /** Angle of the left and right edge (0 = facing the viewer, positive = to the right). */
  startAngle: number;
  endAngle: number;
  arc: number;
  /** Real width over the real height of the label, as printed. */
  aspect: number;
}

/** Position and size of the label on a bottle of the given length. */
export function labelFrame(shape: BottleShape, length: number): LabelFrame {
  const { top, bottom, centerAngle } = shape.label;
  const arc = labelArc(shape.label);
  const height = (top - bottom) * length;
  const radius = radiusAt(shape, (top + bottom) / 2) * length;
  return {
    bottom: bottom * length,
    top: top * length,
    height,
    startAngle: centerAngle - arc / 2,
    endAngle: centerAngle + arc / 2,
    arc,
    aspect: height > 0 ? (arc * radius) / height : 0.75,
  };
}

export interface BackLabelFrame {
  bottom: number;
  top: number;
  startAngle: number;
  endAngle: number;
  arc: number;
}

/** Free space (radians) kept between the front and the back label. */
export const BACK_LABEL_GAP = 0.1;
const MIN_BACK_ARC = 0.15;

/**
 * Where the back label sits: opposite the front label, centred on the front label's height, with the photo's own
 * proportions. A wide photo is shrunk to the free space between the labels. Null when there is no room left.
 */
export function backLabelFrame(shape: BottleShape, length: number, photoAspect: number): BackLabelFrame | null {
  if (!(photoAspect > 0)) return null;
  const front = labelFrame(shape, length);
  const room = 2 * Math.PI - front.arc - 2 * BACK_LABEL_GAP;
  if (room < MIN_BACK_ARC) return null;
  const radius = radiusAt(shape, (shape.label.top + shape.label.bottom) / 2) * length;
  if (radius <= 0 || front.height <= 0) return null;
  let height = front.height;
  let arc = (photoAspect * height) / radius;
  if (arc > room) {
    arc = room;
    height = (arc * radius) / photoAspect;
  }
  const middle = (front.bottom + front.top) / 2;
  const center = shape.label.centerAngle + Math.PI;
  return {
    bottom: middle - height / 2,
    top: middle + height / 2,
    startAngle: center - arc / 2,
    endAngle: center + arc / 2,
    arc,
  };
}

/** The label image is stored at 3:4 with paper-coloured bars when the label has another shape. */
export const LABEL_IMAGE_ASPECT = 900 / 1200;
export const LABEL_FILL_TOLERANCE = 0.03;

export interface UvCrop {
  u0: number;
  v0: number;
  du: number;
  dv: number;
}

/** The part of the stored 3:4 image that holds the label itself (so it keeps its proportions on the bottle). */
export function labelUvCrop(aspect: number): UvCrop {
  if (!(aspect > 0) || Math.abs(aspect - LABEL_IMAGE_ASPECT) / LABEL_IMAGE_ASPECT <= LABEL_FILL_TOLERANCE) {
    return { u0: 0, v0: 0, du: 1, dv: 1 };
  }
  if (aspect > LABEL_IMAGE_ASPECT) {
    const dv = LABEL_IMAGE_ASPECT / aspect;
    return { u0: 0, v0: (1 - dv) / 2, du: 1, dv };
  }
  const du = aspect / LABEL_IMAGE_ASPECT;
  return { u0: (1 - du) / 2, v0: 0, du, dv: 1 };
}

/** Relative size of a bottle in the 3D view: 750 ml = 1, volume to the power of 1/3, within sensible limits. */
export function bottleScale(sizeMl: number | null | undefined): number {
  const ml = sizeMl && sizeMl > 0 ? sizeMl : 750;
  return Math.min(1.6, Math.max(0.6, Math.cbrt(ml / 750)));
}

/** In a rack slot a bottle may be at most this much larger than a 750 ml bottle: the slot is only 3.2 deep. */
export const MAX_RACK_SCALE = 1.1;

/** Size factor of a bottle lying in a rack slot: as in the single view, but within the slot. */
export function rackBottleScale(sizeMl: number | null | undefined): number {
  return Math.min(MAX_RACK_SCALE, bottleScale(sizeMl));
}

// ----- View rotation -----

export const MAX_AZIMUTH = (110 * Math.PI) / 180;
export const MAX_TILT = (25 * Math.PI) / 180;
export const KEY_STEP = (12 * Math.PI) / 180;

export interface ViewAngles {
  /** Around the bottle: 0 = looking at the front. */
  azimuth: number;
  /** Up and down: 0 = level. */
  tilt: number;
}

/** Arrow keys turn the bottle in steps, within the allowed range; other keys return null. */
export function stepView(view: ViewAngles, key: string, big = false, maxAzimuth = MAX_AZIMUTH): ViewAngles | null {
  const step = big ? KEY_STEP * 2 : KEY_STEP;
  const clamp = (v: number, max: number) => Math.min(max, Math.max(-max, v));
  switch (key) {
    case 'ArrowLeft':
      return { ...view, azimuth: clamp(view.azimuth - step, maxAzimuth) };
    case 'ArrowRight':
      return { ...view, azimuth: clamp(view.azimuth + step, maxAzimuth) };
    case 'ArrowUp':
      return { ...view, tilt: clamp(view.tilt + step / 2, MAX_TILT) };
    case 'ArrowDown':
      return { ...view, tilt: clamp(view.tilt - step / 2, MAX_TILT) };
    default:
      return null;
  }
}

// ----- Editing the label placement -----

const MIN_LABEL_HEIGHT = 0.04;
const MIN_LABEL_WIDTH = 0.05;
const MAX_LABEL_WIDTH = Math.PI;

/** Same rule as the server: on the bottle, at least 4 % high, width within the circumference, angle within ±π. */
export function placementValid(label: BottleLabelPlacement): boolean {
  return (
    Number.isFinite(label.top) && Number.isFinite(label.bottom) && Number.isFinite(label.widthFraction) &&
    Number.isFinite(label.centerAngle) &&
    label.bottom >= 0 && label.top <= 1 && label.top - label.bottom >= MIN_LABEL_HEIGHT &&
    label.widthFraction >= MIN_LABEL_WIDTH && label.widthFraction <= MAX_LABEL_WIDTH &&
    Math.abs(label.centerAngle) <= Math.PI
  );
}

/** Moves the whole label up or down, keeping its height and staying on the bottle. */
export function moveLabel(label: BottleLabelPlacement, delta: number): BottleLabelPlacement {
  const height = label.top - label.bottom;
  const bottom = Math.min(1 - height, Math.max(0, label.bottom + delta));
  return { ...label, bottom, top: bottom + height };
}

// ----- Outline on the photo -----

/**
 * A starting outline for the editor: the bottle's profile standing upright in the middle of the photo (mouth at 5 %,
 * base at 95 % of the height), from the base up the left side and down the right side. `aspect` is photo width / height.
 */
export function templateOutline(shape: BottleShape, aspect: number): LabelPoint[] {
  const top = 0.05;
  const base = 0.95;
  const span = base - top;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const side = (sign: number): LabelPoint[] =>
    shape.profile.map((p) => ({ x: clamp(0.5 + (sign * p.radius * span) / aspect), y: base - p.height * span }));
  return [...side(-1), ...side(1).reverse()];
}

/** Same rule as the server: at least 6 points, all inside the photo, enclosing some area. */
export function outlineValid(points: readonly LabelPoint[]): boolean {
  if (points.length < 6 || points.length > 100) return false;
  if (points.some((p) => !(p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1))) return false;
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const q = points[(i + 1) % points.length];
    area += p.x * q.y - q.x * p.y;
  }
  return Math.abs(area) / 2 >= 0.01;
}

function round(value: number): number {
  return Math.round(value * 10000) / 10000;
}
