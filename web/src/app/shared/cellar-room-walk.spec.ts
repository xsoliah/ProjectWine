import { CellarRoom, RoomRack } from '../core/cellar-room';
import {
  FAR_CM,
  WALK_MARGIN_CM,
  WALK_SPEED_CM_PER_S,
  detailedRacks,
  forward,
  isFree,
  lastFreePoint,
  pitchToRack,
  rackAhead,
  rackFront,
  resolveWalk,
  standInFront,
  rowViewPose,
  startPose,
  walkDelta,
  walkObstacles,
  yawFromDirection,
  yawToward,
} from './cellar-room-walk';

const rack = (id: string, placement: RoomRack['placement'], width = 6, height = 5): RoomRack => ({
  id,
  name: id,
  height,
  width,
  occupied: 0,
  free: height * width,
  placement,
  slots: [],
});

const room = (racks: RoomRack[] = [], door: CellarRoom['door'] = null): CellarRoom => ({ widthCm: 400, depthCm: 300, heightCm: 250, racks, door });

describe('resolveWalk', () => {
  it('walks freely in an empty room', () => {
    const r = room();
    expect(resolveWalk({ x: 200, z: 150 }, 30, -20, r, walkObstacles(r))).toEqual({ x: 230, z: 130 });
  });

  it('stops at the wall with the margin and slides along it', () => {
    const r = room();
    const p = resolveWalk({ x: 40, z: 150 }, -50, 30, r, walkObstacles(r));
    expect(p.x).toBe(WALK_MARGIN_CM);
    expect(p.z).toBe(180);
  });

  it('does not leave the room through the door', () => {
    const r = room([], { wall: 0, offsetCm: 150 });
    const p = resolveWalk({ x: 180, z: 40 }, 0, -100, r, walkObstacles(r));
    expect(p.z).toBe(WALK_MARGIN_CM);
  });

  it('stops in front of a rack and does not walk through it', () => {
    // Rack along the back wall: x 100..172, z 0..38 → blocked up to z 63 with the margin.
    const r = room([rack('a', { x: 100, z: 0, rotation: 0 })]);
    const p = resolveWalk({ x: 130, z: 120 }, 0, -100, r, walkObstacles(r));
    expect(p.x).toBe(130);
    expect(p.z).toBeGreaterThanOrEqual(38 + WALK_MARGIN_CM);
    expect(p.z).toBeLessThan(38 + WALK_MARGIN_CM + 1);
  });

  it('slides along a rack when walking at it at an angle', () => {
    const r = room([rack('a', { x: 100, z: 0, rotation: 0 })]);
    const p = resolveWalk({ x: 130, z: 64 }, 20, -20, r, walkObstacles(r));
    expect(p.x).toBe(150);
    expect(p.z).toBeGreaterThanOrEqual(63);
  });

  it('respects a turned rack (its floor area is swapped)', () => {
    // Quarter turn: 38 wide, 72 deep at x 200..238, z 100..172.
    const r = room([rack('a', { x: 200, z: 100, rotation: 1 })]);
    const p = resolveWalk({ x: 150, z: 130 }, 100, 0, r, walkObstacles(r));
    expect(p.x).toBeLessThanOrEqual(200 - WALK_MARGIN_CM);
    expect(p.x).toBeGreaterThan(200 - WALK_MARGIN_CM - 1);
  });

  it('keeps out of a corner on both axes', () => {
    const r = room();
    expect(resolveWalk({ x: 30, z: 30 }, -100, -100, r, walkObstacles(r))).toEqual({ x: WALK_MARGIN_CM, z: WALK_MARGIN_CM });
  });
});

describe('lastFreePoint', () => {
  it('stops in front of a rack on the way', () => {
    const r = room([rack('a', { x: 100, z: 100, rotation: 0 })]);
    const p = lastFreePoint({ x: 130, z: 250 }, { x: 130, z: 50 }, r, walkObstacles(r));
    expect(p.x).toBe(130);
    expect(p.z).toBeGreaterThanOrEqual(138 + WALK_MARGIN_CM);
    expect(isFree(p, r, walkObstacles(r))).toBe(true);
  });

  it('reaches a free target', () => {
    const r = room();
    expect(lastFreePoint({ x: 100, z: 100 }, { x: 200, z: 200 }, r, [])).toEqual({ x: 200, z: 200 });
  });
});

describe('startPose', () => {
  it('stands in the middle and looks at the back wall without racks', () => {
    const pose = startPose(room());
    expect(pose).toEqual({ x: 200, z: 150, yaw: 0 });
  });

  it('looks at the nearest rack', () => {
    // Rack against the left wall, turned: the camera looks to the left (toward -x) = yaw +90°.
    const pose = startPose(room([rack('a', { x: 0, z: 114, rotation: 1 })]));
    expect(pose.yaw).toBeCloseTo(Math.PI / 2, 1);
  });

  it('moves off a rack standing in the middle', () => {
    const r = room([rack('a', { x: 164, z: 131, rotation: 0 })]);
    const pose = startPose(r);
    expect(isFree(pose, r, walkObstacles(r))).toBe(true);
  });
});

describe('standInFront', () => {
  it('stands in front of the rack and looks at it', () => {
    const r = room([rack('a', { x: 100, z: 0, rotation: 0 })]);
    const pose = standInFront(r, 'a')!;
    expect(pose.x).toBeCloseTo(136, 0);
    expect(pose.z).toBeGreaterThan(38 + WALK_MARGIN_CM);
    expect(pose.yaw).toBeCloseTo(0, 5);
  });

  it('respects the rack turned toward -x', () => {
    expect(rackFront(1)).toEqual({ x: -1, z: 0 });
    const r = room([rack('a', { x: 300, z: 100, rotation: 1 })]);
    const pose = standInFront(r, 'a')!;
    expect(pose.x).toBeLessThan(300 - WALK_MARGIN_CM);
    expect(pose.z).toBeCloseTo(136, 0);
  });

  it('is null for an unplaced rack', () => {
    expect(standInFront(room([rack('a', null)]), 'a')).toBeNull();
  });
});

describe('walkDelta', () => {
  it('walks forward in the view direction at walking speed', () => {
    const d = walkDelta(0, 1, 0, 1, 1);
    expect(d.x).toBeCloseTo(0);
    expect(d.z).toBeCloseTo(-WALK_SPEED_CM_PER_S);
  });

  it('strafes to the right of the view direction', () => {
    const d = walkDelta(0, 0, 1, 1, 1);
    expect(d.x).toBeCloseTo(WALK_SPEED_CM_PER_S);
    expect(d.z).toBeCloseTo(0);
  });

  it('is independent of the frame rate', () => {
    const one = walkDelta(0.3, 1, 0, 1, 1 / 30);
    const two = walkDelta(0.3, 1, 0, 1, 1 / 60);
    expect(one.x).toBeCloseTo(2 * two.x);
    expect(one.z).toBeCloseTo(2 * two.z);
  });

  it('is not faster diagonally', () => {
    const d = walkDelta(0, 1, 1, 1, 1);
    expect(Math.hypot(d.x, d.z)).toBeCloseTo(WALK_SPEED_CM_PER_S);
  });

  it('agrees with yawToward and forward', () => {
    const yaw = yawToward({ x: 0, z: 0 }, { x: 3, z: 4 });
    expect(forward(yaw).x).toBeCloseTo(0.6);
    expect(forward(yaw).z).toBeCloseTo(0.8);
  });
});

describe('yawFromDirection', () => {
  it('gives the yaw for the four compass directions', () => {
    expect(yawFromDirection(0, -1)).toBeCloseTo(0);
    expect(yawFromDirection(-1, 0)).toBeCloseTo(Math.PI / 2);
    expect(yawFromDirection(1, 0)).toBeCloseTo(-Math.PI / 2);
    expect(Math.abs(yawFromDirection(0, 1))).toBeCloseTo(Math.PI);
  });

  it('round-trips with forward', () => {
    const f = forward(yawFromDirection(3, -4));
    expect(f.x).toBeCloseTo(0.6);
    expect(f.z).toBeCloseTo(-0.8);
  });
});

describe('detailedRacks', () => {
  // A long room: "near" at the back wall, "far" 5 m further at the front.
  const r: CellarRoom = {
    ...room([rack('near', { x: 100, z: 0, rotation: 0 }), rack('far', { x: 100, z: 562, rotation: 0 }, 2)]),
    depthCm: 600,
  };

  it('details racks up to 3 m away', () => {
    expect(detailedRacks(r, { x: 130, z: 100 }, new Set(), null)).toEqual(['near']);
  });

  it('keeps a detailed rack until 3.5 m', () => {
    const at = { x: 136, z: 38 + 320 };
    expect(detailedRacks(r, at, new Set(), null)).not.toContain('near');
    expect(detailedRacks(r, at, new Set(['near']), null)).toContain('near');
    expect(detailedRacks(r, { x: 136, z: 38 + FAR_CM + 10 }, new Set(['near']), null)).not.toContain('near');
  });

  it('always keeps the rack with a pulled-out row', () => {
    expect(detailedRacks(r, { x: 130, z: 100 }, new Set(), 'far')).toEqual(['far', 'near']);
  });

  it('limits the number of detailed racks', () => {
    const many = room(Array.from({ length: 6 }, (_, i) => rack(`r${i}`, { x: i * 60, z: 0, rotation: 0 }, 2)));
    expect(detailedRacks(many, { x: 200, z: 100 }, new Set(), null, 4)).toHaveLength(4);
  });
});

describe('rackAhead', () => {
  const r = room([rack('a', { x: 100, z: 0, rotation: 0 })]);

  it('is true for a near rack in the view direction', () => {
    expect(rackAhead(r, 'a', { x: 136, z: 150, yaw: 0 })).toBe(true);
  });

  it('is false when looking away', () => {
    expect(rackAhead(r, 'a', { x: 136, z: 150, yaw: Math.PI })).toBe(false);
  });

  it('is false for a far rack', () => {
    const long = { ...r, depthCm: 600 };
    expect(rackAhead(long, 'a', { x: 136, z: 560, yaw: 0 })).toBe(false);
  });
});

describe('pitchToRack', () => {
  it('looks down at a low rack', () => {
    const r = room([rack('a', { x: 100, z: 0, rotation: 0 })]);
    expect(pitchToRack(r, 'a', { x: 136, z: 150 })).toBeLessThan(-0.3);
  });
});

describe('rowViewPose', () => {
  it('holds the camera level with the standing bottles of the row', () => {
    const r = room([rack('a', { x: 100, z: 0, rotation: 0 }, 6, 5)]);
    const top = rowViewPose(r, 'a', 1, 65, 1.5)!;
    const middle = rowViewPose(r, 'a', 3, 65, 1.5)!;
    // Row 1 middle: 2.5 cells above the middle (30 cm) - frame middle at 30.4 cm - plus the upright lift.
    expect(top.eyeCm).toBeCloseTo(30.36 + 24 + 2.4, 0);
    expect(top.eyeCm - middle.eyeCm).toBeCloseTo(24, 5);
    expect(top.pose.yaw).toBeCloseTo(0, 5);
    expect(top.pose.x).toBeCloseTo(136, 0);
  });

  it('rises with the podium and stays under the ceiling', () => {
    const r = room([rack('a', { x: 100, z: 0, rotation: 0, elevationCm: 150 }, 6, 5)]);
    expect(rowViewPose(r, 'a', 5, 65, 1.5)!.eyeCm).toBeCloseTo(150 + 30.36 - 24 + 2.4, 0);
    expect(rowViewPose(r, 'a', 1, 65, 1.5)!.eyeCm).toBeLessThanOrEqual(240);
  });

  it('never goes below 25 cm', () => {
    const r = room([rack('a', { x: 100, z: 0, rotation: 0 }, 6, 1)]);
    expect(rowViewPose(r, 'a', 1, 65, 1.5)!.eyeCm).toBeGreaterThanOrEqual(25);
  });

  it('stands in front of the pulled-out bottles', () => {
    const r = room([rack('a', { x: 100, z: 0, rotation: 0 })]);
    expect(rowViewPose(r, 'a', 3, 65, 1.5)!.pose.z).toBeGreaterThan(19 + 2.6 * 12 + 30 - 1);
  });
});
