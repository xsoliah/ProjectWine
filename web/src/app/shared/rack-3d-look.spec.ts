import { BOTTLE_LENGTH } from '../core/bottle';
import { RackSlot, WineType } from '../core/models';
import {
  focusKeyAction,
  focusDistance,
  focusTarget,
  frameDistance,
  neighborSlot,
  rowPosition,
  tapAction,
  CAPSULE_BY_TYPE,
  CLEAR_GLASS,
  FILL_LEVEL,
  GLASS_PALETTES,
  TINTED_GLASS,
  WINE_COLORS,
  glassColor,
  isClearGlass,
  ATLAS_SIZE,
  BACK_CLEARANCE,
  backClearShift,
  uprightCenterY,
  UPRIGHT_LIFT,
  LabelAtlas,
  TILE_GUTTER,
  wineColor,
  PULL_DISTANCE,
  PULL_PITCH,
  PULL_ROLL,
  TILE_COUNT,
  slidePose,
} from './rack-3d-look';

const TYPES: WineType[] = ['Red', 'White', 'Rose', 'Sparkling', 'Dessert', 'Fortified', 'Other'];

function channels(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

const GLASS_BY_TYPE = GLASS_PALETTES.dark;

describe('glass palette', () => {
  it('has a glass and capsule color for every wine type', () => {
    for (const type of TYPES) {
      expect(GLASS_BY_TYPE[type]).toMatch(/^#[0-9a-f]{6}$/);
      expect(CAPSULE_BY_TYPE[type]).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('is natural: no glass is bright red or fully saturated', () => {
    for (const type of TYPES) {
      const [r, g, b] = channels(GLASS_BY_TYPE[type]);
      const max = Math.max(r, g, b);
      const saturation = max === 0 ? 0 : (max - Math.min(r, g, b)) / max;
      if (type !== 'White' && type !== 'Rose') expect(max).toBeLessThanOrEqual(0xc8);
      expect(saturation).toBeLessThan(0.8);
      expect(r > 0x60 && g * 2 < r && b * 2 < r).toBe(false); // no bright red; amber is fine
    }
  });

  it('makes white wine glass light, barely saturated and greener than yellow', () => {
    const [r, g, b] = channels(GLASS_BY_TYPE.White);
    const max = Math.max(r, g, b);
    expect(max).toBeGreaterThanOrEqual(0xd0);
    expect((max - Math.min(r, g, b)) / max).toBeLessThan(0.15);
    expect(g).toBeGreaterThanOrEqual(r);
  });

  it('makes only white wine glass the lightest see-through glass', () => {
    for (const type of TYPES) expect(isClearGlass(type)).toBe(type === 'White');
    expect(CLEAR_GLASS.opacity).toBeGreaterThan(0.2);
    expect(CLEAR_GLASS.opacity).toBeLessThan(0.6);
  });

  it('makes the glass of all other types translucent, about 0.75, so the wine shows', () => {
    expect(TINTED_GLASS.opacity).toBeGreaterThan(0.7);
    expect(TINTED_GLASS.opacity).toBeLessThan(0.8);
    expect(TINTED_GLASS.opacity).toBeGreaterThan(CLEAR_GLASS.opacity);
  });

  it('keeps rose pinkish and dessert wine amber, both distinct from white', () => {
    const [r, g] = channels(GLASS_BY_TYPE.Rose);
    expect(r).toBeGreaterThan(g);
    const [dr, , db] = channels(GLASS_BY_TYPE.Dessert);
    expect(dr).toBeGreaterThan(db * 2);
  });

  it('makes red wine glass very dark', () => {
    const [r, g, b] = channels(GLASS_BY_TYPE.Red);
    expect(Math.max(r, g, b)).toBeLessThan(0x30);
  });
});

describe('glass tints', () => {
  it('keeps "dark" at the former colors', () => {
    expect(GLASS_PALETTES.dark).toEqual({
      Red: '#101a0c',
      White: '#d2e6cf',
      Rose: '#d9b4b0',
      Sparkling: '#1f2c17',
      Dessert: '#9a6a24',
      Fortified: '#24170d',
      Other: '#34402f',
    });
  });

  it('makes "green" visibly greener for red, sparkling, other and white wine', () => {
    for (const type of ['Red', 'Sparkling', 'Other', 'White'] as WineType[]) {
      const [dr, dg, db] = channels(GLASS_PALETTES.dark[type]);
      const [r, g, b] = channels(GLASS_PALETTES.green[type]);
      expect(g - Math.max(r, b)).toBeGreaterThan(dg - Math.max(dr, db));
      expect(g).toBeGreaterThan(r);
      expect(g).toBeGreaterThan(b);
    }
  });

  it('keeps green red wine glass dark and green white wine glass light', () => {
    expect(Math.max(...channels(GLASS_PALETTES.green.Red))).toBeLessThan(0x50);
    expect(Math.min(...channels(GLASS_PALETTES.green.White))).toBeGreaterThanOrEqual(0xb0);
  });

  it('leaves rose, dessert and fortified wine glass unchanged', () => {
    for (const type of ['Rose', 'Dessert', 'Fortified'] as WineType[]) {
      expect(GLASS_PALETTES.green[type]).toBe(GLASS_PALETTES.dark[type]);
    }
  });

  it('looks up the color by tint and falls back to Other', () => {
    expect(glassColor('Red', 'green')).toBe(GLASS_PALETTES.green.Red);
    expect(glassColor('Red', 'dark')).toBe(GLASS_PALETTES.dark.Red);
    expect(glassColor(null, 'green')).toBe(GLASS_PALETTES.green.Other);
    expect(glassColor('Unknown' as WineType, 'dark')).toBe(GLASS_PALETTES.dark.Other);
  });
});

describe('simulated wine', () => {
  it('fills every bottle to the same level, in the shoulder below the neck', () => {
    expect(FILL_LEVEL).toBeGreaterThan(0.6);
    expect(FILL_LEVEL).toBeLessThan(0.8);
  });

  it('has a wine colour for every wine type that differs from the glass colour', () => {
    for (const type of TYPES) {
      expect(WINE_COLORS[type]).toMatch(/^#[0-9a-f]{6}$/);
      expect(WINE_COLORS[type]).not.toBe(GLASS_BY_TYPE[type]);
    }
  });

  it('gives red wine a dark ruby, white wine a pale yellow, rose a salmon and sparkling a light gold', () => {
    const [rr, rg, rb] = channels(WINE_COLORS.Red);
    expect(rr).toBeGreaterThan(rg);
    expect(rr).toBeGreaterThan(rb);
    expect(Math.max(...channels(WINE_COLORS.Red))).toBeLessThan(0x80);
    const [wr, wg, wb] = channels(WINE_COLORS.White);
    expect(wb).toBeLessThan(Math.min(wr, wg) * 0.7);
    const [pr, pg] = channels(WINE_COLORS.Rose);
    expect(pr).toBeGreaterThan(pg);
    const [sr, sg, sb] = channels(WINE_COLORS.Sparkling);
    expect(sb).toBeLessThan(Math.min(sr, sg) * 0.7);
  });

  it('looks up the wine colour by type and falls back to Other', () => {
    expect(wineColor('Red')).toBe(WINE_COLORS.Red);
    expect(wineColor(null)).toBe(WINE_COLORS.Other);
    expect(wineColor('Unknown' as WineType)).toBe(WINE_COLORS.Other);
  });
});

describe('LabelAtlas', () => {
  it('maps no image to the neutral tile 0', () => {
    const atlas = new LabelAtlas();
    expect(atlas.assign(null)).toEqual({ tile: 0, isNew: false });
    expect(atlas.assign(undefined)).toEqual({ tile: 0, isNew: false });
  });

  it('gives the same image the same tile and marks it new only once', () => {
    const atlas = new LabelAtlas();
    const first = atlas.assign('a');
    expect(first.tile).toBeGreaterThan(0);
    expect(first.isNew).toBe(true);
    expect(atlas.assign('a')).toEqual({ tile: first.tile, isNew: false });
    expect(atlas.assign('b').tile).not.toBe(first.tile);
  });

  it('falls back to tile 0 when there are more images than tiles', () => {
    const atlas = new LabelAtlas();
    for (let i = 1; i < TILE_COUNT; i++) expect(atlas.assign(`img${i}`).tile).toBe(i);
    expect(atlas.assign('overflow')).toEqual({ tile: 0, isNew: false });
  });

  it('keeps tile rectangles inside the atlas without overlap', () => {
    const seen = new Set<string>();
    for (let tile = 0; tile < TILE_COUNT; tile++) {
      const r = LabelAtlas.rect(tile);
      expect(r.x + r.width).toBeLessThanOrEqual(ATLAS_SIZE);
      expect(r.y + r.height).toBeLessThanOrEqual(ATLAS_SIZE);
      seen.add(`${r.x},${r.y}`);
    }
    expect(seen.size).toBe(TILE_COUNT);
  });

  it('keeps the label UVs inside its tile, clear of the gutter', () => {
    for (const tile of [0, 1, TILE_COUNT - 1]) {
      const r = LabelAtlas.rect(tile);
      const [u0, v0, du, dv] = LabelAtlas.uvRect(tile);
      expect(u0 * ATLAS_SIZE).toBeGreaterThanOrEqual(r.x + TILE_GUTTER);
      expect((u0 + du) * ATLAS_SIZE).toBeLessThanOrEqual(r.x + r.width - TILE_GUTTER + 1e-6);
      expect((1 - v0 - dv) * ATLAS_SIZE).toBeGreaterThanOrEqual(r.y + TILE_GUTTER - 1e-6);
      expect((1 - v0) * ATLAS_SIZE).toBeLessThanOrEqual(r.y + r.height - TILE_GUTTER + 1e-6);
    }
  });
});

describe('backClearShift', () => {
  it('leaves a bottle that fits where it is', () => {
    expect(backClearShift(0.8, 3.2, 0)).toBe(0);
  });

  it('moves a large bottle forward until its base is inside the back', () => {
    const shift = backClearShift(1.1, 3.2, 0);
    expect(shift).toBeGreaterThan(0);
    expect(shift - (BOTTLE_LENGTH * 1.1) / 2).toBeCloseTo(-3.2 / 2 + BACK_CLEARANCE);
  });

  it('measures from the back of the frame, wherever the bottle centre is', () => {
    expect(backClearShift(1.1, 3.4, -0.1)).toBeCloseTo(backClearShift(1.1, 3.2, 0));
  });
});

describe('uprightCenterY', () => {
  it('lifts a bottle in a high row only by UPRIGHT_LIFT', () => {
    expect(uprightCenterY(1, 1, -3)).toBeCloseTo(1 + UPRIGHT_LIFT);
  });

  it('keeps the base of a bottle in the lowest row on the floor', () => {
    const y = uprightCenterY(-2, 1.1, -2.53);
    expect(y - (BOTTLE_LENGTH * 1.1) / 2).toBeCloseTo(-2.53);
  });
});

describe('slidePose', () => {
  it('rests in the shelf at 0 and is fully out at 1', () => {
    expect(slidePose(0)).toEqual({ z: 0, roll: 0, pitch: 0 });
    const out = slidePose(1);
    expect(out.z).toBeCloseTo(PULL_DISTANCE);
    expect(out.roll).toBeCloseTo(Math.PI);
    expect(out.pitch).toBeCloseTo(Math.PI / 2);
    expect(PULL_ROLL).toBeCloseTo(Math.PI);
    expect(PULL_PITCH).toBeCloseTo(Math.PI / 2);
  });

  it('stands up only after the bottle has mostly slid out', () => {
    expect(slidePose(0.3).pitch).toBe(0);
    expect(slidePose(0.3).z).toBeGreaterThan(PULL_DISTANCE / 2);
  });

  it('moves monotonically and clamps out-of-range progress', () => {
    let previous = slidePose(0);
    for (let i = 1; i <= 20; i++) {
      const pose = slidePose(i / 20);
      expect(pose.z).toBeGreaterThanOrEqual(previous.z);
      expect(pose.roll).toBeGreaterThanOrEqual(previous.roll);
      expect(pose.pitch).toBeGreaterThanOrEqual(previous.pitch);
      previous = pose;
    }
    expect(slidePose(-1)).toEqual(slidePose(0));
    expect(slidePose(2)).toEqual(slidePose(1));
  });
});

function slot(id: string, row: number, column: number): RackSlot {
  return { id, row, column, wine: { id: 'w' + id, name: id, producer: null, vintage: null, type: 'Red' } };
}

describe('zoom onto a bottle', () => {
  it('frames an object so that it fills the requested share of the view', () => {
    const distance = frameDistance(35, 2.9, 0.9);
    const visible = 2 * distance * Math.tan((35 / 2) * (Math.PI / 180));
    expect(2.9 / visible).toBeCloseTo(0.9, 6);
  });

  it('moves farther away for a narrower free area, wider view or bigger bottle', () => {
    expect(focusDistance(35, 1, 0.28)).toBeGreaterThan(focusDistance(35, 1, 0));
    expect(focusDistance(35, 1.3, 0.28)).toBeGreaterThan(focusDistance(35, 1, 0.28));
    expect(focusDistance(60, 1, 0.28)).toBeLessThan(focusDistance(35, 1, 0.28));
  });

  it('aims at the middle of the upright bottle in front of its row', () => {
    const target = focusTarget(-2, 3, 1.2);
    expect(target.x).toBe(-2);
    expect(target.z).toBe(PULL_DISTANCE);
    expect(target.y).toBeCloseTo(3 + 0.2 * 1.2, 6);
  });
});

describe('navigating between bottles of a row', () => {
  const slots = [slot('a', 2, 5), slot('b', 2, 1), slot('c', 2, 3), slot('d', 1, 2)];

  it('finds the neighbor on the left and right, skipping free slots', () => {
    expect(neighborSlot(slots, slots[2], 'next')?.id).toBe('a');
    expect(neighborSlot(slots, slots[2], 'prev')?.id).toBe('b');
    expect(neighborSlot(slots, slots[1], 'next')?.id).toBe('c');
    expect(neighborSlot(slots, slots[0], 'prev')?.id).toBe('c');
  });

  it('returns null at the ends of the row and never leaves the row', () => {
    expect(neighborSlot(slots, slots[0], 'next')).toBeNull();
    expect(neighborSlot(slots, slots[1], 'prev')).toBeNull();
    expect(neighborSlot(slots, slots[3], 'next')).toBeNull();
    expect(neighborSlot(slots, slots[3], 'prev')).toBeNull();
  });

  it('reports the rank among the occupied slots of the row', () => {
    expect(rowPosition(slots, slots[2])).toEqual({ rank: 2, count: 3 });
    expect(rowPosition(slots, slots[3])).toEqual({ rank: 1, count: 1 });
  });
});

describe('keys while a bottle is focused', () => {
  it('maps arrows to the neighbours and Escape to leaving the zoom', () => {
    expect(focusKeyAction('ArrowLeft', 'BODY', false)).toBe('prev');
    expect(focusKeyAction('ArrowRight', 'BUTTON', false)).toBe('next');
    expect(focusKeyAction('Escape', undefined, false)).toBe('close');
    expect(focusKeyAction('Enter', 'BODY', false)).toBeNull();
  });

  it('ignores keys in form fields and while a modal is open', () => {
    expect(focusKeyAction('ArrowRight', 'INPUT', false)).toBeNull();
    expect(focusKeyAction('ArrowLeft', 'TEXTAREA', false)).toBeNull();
    expect(focusKeyAction('ArrowRight', 'BODY', true)).toBeNull();
  });
});

describe('what a tap without a bottle does', () => {
  it('slides the selected row back in on empty space or a free slot of that row', () => {
    expect(tapAction(null, 2, false)).toBe('deselect');
    expect(tapAction(2, 2, false)).toBe('deselect');
  });

  it('selects the row of a slot in another row, or when nothing is selected', () => {
    expect(tapAction(4, 2, false)).toBe('select');
    expect(tapAction(3, null, false)).toBe('select');
    expect(tapAction(4, 2, true)).toBe('select');
  });

  it('does nothing on empty space without a selected row', () => {
    expect(tapAction(null, null, false)).toBe('none');
  });

  it('goes back to the row view while a bottle is focused', () => {
    expect(tapAction(null, 2, true)).toBe('empty');
    expect(tapAction(2, 2, true)).toBe('empty');
  });
});
