import { isBarrel, pulledRowSpan, rackDepthCm, rackHeightCm, rackWidthCm, slotCenter } from '../core/rack-types';
import { CellarRoom, Rect, footprint } from '../core/cellar-room';

/**
 * Walking through the cellar room (first person): the camera position on the floor plan in cm, with walls and racks as
 * obstacles. Pure functions without three.js, so the rules can be tested on their own.
 *
 * Directions: x runs along the room's width, z along its depth (back wall at z = 0). The view direction is the yaw
 * angle around the vertical axis as in three.js: yaw 0 looks toward -z (the back wall), positive yaw turns left.
 */

/** Eye height above the floor. */
export const EYE_HEIGHT_CM = 160;
/** Distance the camera keeps from walls and from the floor area of every rack. */
export const WALK_MARGIN_CM = 25;
/** Walking speed at full input. */
export const WALK_SPEED_CM_PER_S = 120;
/** Time to reach full speed from standing (and to stop again). */
export const WALK_RAMP_S = 0.15;
/** Racks up to this distance show detailed bottles and can be operated. */
export const NEAR_CM = 300;
/** A detailed rack switches back to the simple view only beyond this distance (no flicker at the border). */
export const FAR_CM = 350;

export interface WalkPoint {
  x: number;
  z: number;
}

export interface WalkPose extends WalkPoint {
  yaw: number;
}

/** Floor areas of the placed racks, grown by the walking margin. */
export function walkObstacles(room: CellarRoom, margin = WALK_MARGIN_CM): Rect[] {
  return room.racks
    .filter((rack) => rack.placement)
    .map((rack) => {
      const r = footprint(rack, rack.placement!);
      return { x: r.x - margin, z: r.z - margin, w: r.w + 2 * margin, d: r.d + 2 * margin };
    });
}

function inside(p: WalkPoint, r: Rect): boolean {
  return p.x > r.x && p.x < r.x + r.w && p.z > r.z && p.z < r.z + r.d;
}

/** Whether the camera may stand at `p`: inside the walls (with margin) and outside every obstacle. */
export function isFree(p: WalkPoint, room: CellarRoom, obstacles: Rect[], margin = WALK_MARGIN_CM): boolean {
  if (p.x < margin || p.x > room.widthCm - margin || p.z < margin || p.z > room.depthCm - margin) return false;
  return !obstacles.some((r) => inside(p, r));
}

/** Keeps a coordinate within the walls (with margin); a room narrower than twice the margin keeps its middle. */
function clampAxis(value: number, size: number, margin: number): number {
  if (size <= 2 * margin) return size / 2;
  return Math.min(Math.max(value, margin), size - margin);
}

/**
 * One walking step from `from` by (dx, dz): x and z are moved one after the other, so a blocked axis does not stop
 * the other one and the camera slides along walls and racks. Never ends inside a wall or a rack.
 */
export function resolveWalk(from: WalkPoint, dx: number, dz: number, room: CellarRoom, obstacles: Rect[]): WalkPoint {
  let x = from.x;
  let z = from.z;
  const nx = clampAxis(x + dx, room.widthCm, WALK_MARGIN_CM);
  if (!obstacles.some((r) => inside({ x: nx, z }, r))) x = nx;
  else x = slideTo(x, nx, (value) => !obstacles.some((r) => inside({ x: value, z }, r)));
  const nz = clampAxis(z + dz, room.depthCm, WALK_MARGIN_CM);
  if (!obstacles.some((r) => inside({ x, z: nz }, r))) z = nz;
  else z = slideTo(z, nz, (value) => !obstacles.some((r) => inside({ x, z: value }, r)));
  return { x, z };
}

/** Moves from `from` toward `to` as far as `free` allows (binary search on the line), at least staying at `from`. */
function slideTo(from: number, to: number, free: (value: number) => boolean): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    if (free(from + (to - from) * mid)) lo = mid;
    else hi = mid;
  }
  return from + (to - from) * lo;
}

/**
 * The farthest point on the straight line from `from` to `to` that can be reached without crossing a wall or a rack
 * (the camera stops in front of an obstacle; there is no path finding around it).
 */
export function lastFreePoint(from: WalkPoint, to: WalkPoint, room: CellarRoom, obstacles: Rect[], stepCm = 5): WalkPoint {
  const length = Math.hypot(to.x - from.x, to.z - from.z);
  const steps = Math.max(1, Math.ceil(length / stepCm));
  let last = from;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const p = { x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t };
    if (!isFree(p, room, obstacles)) break;
    last = p;
  }
  return last;
}

/** Yaw that looks from `from` toward `to`. */
export function yawToward(from: WalkPoint, to: WalkPoint): number {
  return Math.atan2(-(to.x - from.x), -(to.z - from.z));
}

/** Yaw of a horizontal view direction (dx, dz). */
export function yawFromDirection(dx: number, dz: number): number {
  return Math.atan2(-dx, -dz);
}

/** Unit vector (on the floor) of the view direction `yaw`. */
export function forward(yaw: number): WalkPoint {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
}

/** Walking delta in cm for one frame: input `forwardAmount`/`strafe` (-1 … 1) at `speed` (0 … 1 of full speed). */
export function walkDelta(yaw: number, forwardAmount: number, strafe: number, speed: number, dtSeconds: number): WalkPoint {
  const length = Math.hypot(forwardAmount, strafe);
  if (length === 0 || speed === 0) return { x: 0, z: 0 };
  const f = forwardAmount / Math.max(1, length);
  const s = strafe / Math.max(1, length);
  const dir = forward(yaw);
  const distance = WALK_SPEED_CM_PER_S * speed * dtSeconds;
  // Right of the view direction is (−dir.z, dir.x) turned: (−(−cos), −sin) → (cos yaw, −sin yaw).
  return {
    x: (dir.x * f + Math.cos(yaw) * s) * distance,
    z: (dir.z * f - Math.sin(yaw) * s) * distance,
  };
}

/** Centre of a placed rack's floor area. */
export function rackCenter(rack: { width: number }, rect: Rect): WalkPoint {
  return { x: rect.x + rect.w / 2, z: rect.z + rect.d / 2 };
}

/** Direction the front of a rack faces (on the floor) for its placement rotation (0 = toward +z). */
export function rackFront(rotation: number): WalkPoint {
  const angle = -rotation * (Math.PI / 2);
  return { x: Math.round(Math.sin(angle) * 1e6) / 1e6, z: Math.round(Math.cos(angle) * 1e6) / 1e6 };
}

/** Distance from `p` to the floor area `rect` (0 inside it). */
export function distanceToRect(p: WalkPoint, rect: Rect): number {
  const dx = Math.max(rect.x - p.x, 0, p.x - (rect.x + rect.w));
  const dz = Math.max(rect.z - p.z, 0, p.z - (rect.z + rect.d));
  return Math.hypot(dx, dz);
}

/** The nearest free point to `p` (searched in rings of 10 cm), or the room's middle when there is none. */
export function nearestFree(p: WalkPoint, room: CellarRoom, obstacles: Rect[]): WalkPoint {
  if (isFree(p, room, obstacles)) return p;
  const maxRadius = Math.hypot(room.widthCm, room.depthCm);
  for (let radius = 10; radius <= maxRadius; radius += 10) {
    const count = Math.max(8, Math.round((2 * Math.PI * radius) / 10));
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * 2 * Math.PI;
      const q = { x: p.x + Math.cos(angle) * radius, z: p.z + Math.sin(angle) * radius };
      if (isFree(q, room, obstacles)) return q;
    }
  }
  return { x: room.widthCm / 2, z: room.depthCm / 2 };
}

/**
 * Where to stand when the walk starts: a free spot near the middle of the room, looking at the nearest rack (or at
 * the back wall when there is none).
 */
export function startPose(room: CellarRoom): WalkPose {
  const obstacles = walkObstacles(room);
  const p = nearestFree({ x: room.widthCm / 2, z: room.depthCm / 2 }, room, obstacles);
  let nearest: WalkPoint | null = null;
  let best = Infinity;
  for (const rack of room.racks) {
    if (!rack.placement) continue;
    const rect = footprint(rack, rack.placement);
    const d = distanceToRect(p, rect);
    if (d < best) {
      best = d;
      nearest = rackCenter(rack, rect);
    }
  }
  return { ...p, yaw: nearest ? yawToward(p, nearest) : 0 };
}

/**
 * Where to stand in front of a rack to look at it: on the line out of its front, far enough to see it whole (but not
 * farther than needed), moved closer when something is in the way. Looks at the rack.
 */
export function standInFront(room: CellarRoom, rackId: string): WalkPose | null {
  const rack = room.racks.find((r) => r.id === rackId);
  if (!rack?.placement) return null;
  const obstacles = walkObstacles(room);
  const rect = footprint(rack, rack.placement);
  const center = rackCenter(rack, rect);
  const front = rackFront(rack.placement.rotation);
  const halfDepth = Math.abs(front.x) > 0.5 ? rect.w / 2 : rect.d / 2;
  const size = Math.max(rackHeightCm(rack), rackWidthCm(rack));
  const distance = Math.min(Math.max(size * 0.9, 90), 250);
  const near = { x: center.x + front.x * (halfDepth + WALK_MARGIN_CM + 1), z: center.z + front.z * (halfDepth + WALK_MARGIN_CM + 1) };
  const far = { x: center.x + front.x * (halfDepth + distance), z: center.z + front.z * (halfDepth + distance) };
  const p = isFree(near, room, obstacles) ? lastFreePoint(near, far, room, obstacles) : nearestFree(far, room, obstacles);
  return { ...p, yaw: yawToward(p, center) };
}

/** Distance from the camera to the floor area of a placed rack (Infinity when not placed). */
export function rackDistance(room: CellarRoom, rackId: string, p: WalkPoint): number {
  const rack = room.racks.find((r) => r.id === rackId);
  return rack?.placement ? distanceToRect(p, footprint(rack, rack.placement)) : Infinity;
}

/**
 * Racks shown with detailed bottles: near ones (≤ NEAR_CM, staying detailed up to FAR_CM), plus `keep` (the rack with
 * a pulled-out row), at most `max` - the nearest win.
 */
export function detailedRacks(room: CellarRoom, p: WalkPoint, current: ReadonlySet<string>, keep: string | null, max = 4): string[] {
  const candidates: { id: string; distance: number }[] = [];
  for (const rack of room.racks) {
    if (!rack.placement) continue;
    const distance = distanceToRect(p, footprint(rack, rack.placement));
    const limit = current.has(rack.id) ? FAR_CM : NEAR_CM;
    if (rack.id === keep || distance <= limit) candidates.push({ id: rack.id, distance: rack.id === keep ? -1 : distance });
  }
  return candidates
    .sort((a, b) => a.distance - b.distance)
    .slice(0, max)
    .map((c) => c.id);
}

/**
 * Whether a rack is near (≤ NEAR_CM) and roughly ahead of `pose` (its centre within `maxAngle` of the view direction):
 * then choosing it needs no camera move.
 */
export function rackAhead(room: CellarRoom, rackId: string, pose: WalkPose, maxAngle = 0.6): boolean {
  const rack = room.racks.find((r) => r.id === rackId);
  if (!rack?.placement) return false;
  const rect = footprint(rack, rack.placement);
  if (distanceToRect(pose, rect) > NEAR_CM) return false;
  const diff = yawToward(pose, rackCenter(rack, rect)) - pose.yaw;
  return Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff))) <= maxAngle;
}

/** Pitch (negative = down) that looks from eye height at `p` at the middle of a rack's height. */
export function pitchToRack(room: CellarRoom, rackId: string, p: WalkPoint): number {
  const rack = room.racks.find((r) => r.id === rackId);
  if (!rack?.placement) return 0;
  const rect = footprint(rack, rack.placement);
  const center = rackCenter(rack, rect);
  const middle = (rack.placement.elevationCm ?? 0) + rackHeightCm(rack) / 2;
  return -Math.atan2(EYE_HEIGHT_CM - middle, Math.max(1, Math.hypot(center.x - p.x, center.z - p.z)));
}

// Rack units (one 12 cm cell) of the detailed rack model, repeated here so this file stays free of three.js.
const UNIT_CM = 12;
const MODEL_RACK_DEPTH = 3.2;
const MODEL_BOARD = 0.06;
const MODEL_PULL_DISTANCE = 2.6;
const MODEL_UPRIGHT_LIFT = 0.2;
const MODEL_BOTTLE_LENGTH = 2.9;

/** Where to stand and how high to hold the camera to look at a pulled-out row straight on. */
export interface RowView {
  pose: WalkPose;
  /** Camera height above the floor in cm: the middle of the standing bottles. */
  eyeCm: number;
}

/**
 * Camera for a pulled-out row: level with the middle of the standing bottles (however high the rack or its podium
 * is), straight in front of the row and far enough away that the whole row fits into the view (`fovDegrees` vertical,
 * `aspect` width / height). Moved closer when a wall or rack is in the way.
 */
export function rowViewPose(room: CellarRoom, rackId: string, row: number, fovDegrees: number, aspect: number): RowView | null {
  const rack = room.racks.find((r) => r.id === rackId);
  if (!rack?.placement) return null;
  const rect = footprint(rack, rack.placement);
  const center = rackCenter(rack, rect);
  const front = rackFront(rack.placement.rotation);

  const frameCm = isBarrel(rack) ? rackHeightCm(rack) : ((rack.height ?? 0) + MODEL_BOARD) * UNIT_CM;
  const rowY = slotCenter(rack, row, 1).y;
  const bottleMiddle = (rack.placement.elevationCm ?? 0) + frameCm / 2 + (rowY + MODEL_UPRIGHT_LIFT) * UNIT_CM;
  const eyeCm = Math.min(Math.max(bottleMiddle, 25), room.heightCm - 10);

  // The standing bottles are this far in front of the rack's middle.
  const frontShift = (rackDepthCm(rack) / UNIT_CM - MODEL_RACK_DEPTH) / 2;
  const bottlesAhead = (MODEL_PULL_DISTANCE + frontShift) * UNIT_CM;
  const halfFov = ((fovDegrees / 2) * Math.PI) / 180;
  const byHeight = (MODEL_BOTTLE_LENGTH * UNIT_CM * 1.3) / 2 / Math.tan(halfFov);
  const byWidth = ((pulledRowSpan(rack) + 1) * UNIT_CM) / 2 / (Math.tan(halfFov) * Math.max(aspect, 0.3));
  const distance = Math.max(byHeight, byWidth, 60);

  const obstacles = walkObstacles(room);
  const halfDepth = Math.abs(front.x) > 0.5 ? rect.w / 2 : rect.d / 2;
  const nearCm = Math.max(halfDepth + WALK_MARGIN_CM + 1, bottlesAhead + 30);
  const near = { x: center.x + front.x * nearCm, z: center.z + front.z * nearCm };
  const far = { x: center.x + front.x * (bottlesAhead + distance), z: center.z + front.z * (bottlesAhead + distance) };
  const p = isFree(near, room, obstacles) ? lastFreePoint(near, far, room, obstacles) : nearestFree(far, room, obstacles);
  return { pose: { ...p, yaw: yawToward(p, center) }, eyeCm };
}
