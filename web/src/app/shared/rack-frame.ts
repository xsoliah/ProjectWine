import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  DoubleSide,
  InstancedMesh,
  LatheGeometry,
  Material,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import {
  BARREL_DEPTH_CM,
  CELL_CM,
  RackShape,
  STAVE_CM,
  SHELF_CM,
  barrelInnerDiameterCm,
  isBarrel,
  rackDepthCm,
  rackHeightCm,
  rackWidthCm,
} from '../core/rack-types';

/** Length of the whole barrel the rack is cut from (for the curve of the staves). */
const FULL_BARREL_CM = 90;

/** Thickness of a wooden board in rack units (1 = 12 cm). */
export const FRAME_BOARD = 0.06;

/** Materials of all rack frames of one scene; created once, disposed by the owner. */
export class FrameMaterials {
  readonly wood = new MeshStandardMaterial({ color: '#8b5e34', roughness: 0.8 });
  readonly backWood = new MeshStandardMaterial({ color: '#5c3b21', roughness: 0.9 });
  readonly lightWood = new MeshStandardMaterial({ color: '#a8743f', roughness: 0.75 });
  readonly metal = new MeshStandardMaterial({ color: '#3b3d40', roughness: 0.45, metalness: 0.75 });
  readonly barrel = new MeshStandardMaterial({ color: '#7a4a26', roughness: 0.85, side: DoubleSide, flatShading: true });
  readonly barrelInside = new MeshStandardMaterial({ color: '#4a2a14', roughness: 0.95 });
  readonly hoop = new MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.5, metalness: 0.7 });

  dispose(): void {
    for (const m of [this.wood, this.backWood, this.lightWood, this.metal, this.barrel, this.barrelInside, this.hoop]) m.dispose();
  }
}

export interface RackFrame {
  objects: Object3D[];
  disposables: (BufferGeometry | Material)[];
}

/** Depth of a rack in rack units. */
export function frameDepth(rack: RackShape): number {
  return rackDepthCm(rack) / CELL_CM;
}

/**
 * The frame of a rack in rack units, centred on the origin, front toward +Z: wooden boxes (Closed), posts and rails
 * (Open), a metal grid (Metal) or a lying barrel with a shelf board (Barrel).
 */
export function buildRackFrame(rack: RackShape, materials: FrameMaterials): RackFrame {
  switch (rack.type ?? 'Closed') {
    case 'Open':
      return openFrame(rack, materials);
    case 'Metal':
      return metalFrame(rack, materials);
    case 'Barrel':
      return barrelFrame(rack, materials);
    default:
      return closedFrame(rack, materials);
  }
}

/** A list of boxes as one instanced mesh: [x, y, z, sx, sy, sz]. */
function boxes(items: number[][], material: Material, frame: RackFrame): void {
  if (items.length === 0) return;
  const geometry = new BoxGeometry(1, 1, 1);
  const mesh = new InstancedMesh(geometry, material, items.length);
  const m = new Matrix4();
  items.forEach(([x, y, z, sx, sy, sz], i) => mesh.setMatrixAt(i, m.compose(new Vector3(x, y, z), new Quaternion(), new Vector3(sx, sy, sz))));
  mesh.computeBoundingSphere();
  frame.objects.push(mesh);
  frame.disposables.push(geometry);
}

function closedFrame(rack: RackShape, mat: FrameMaterials): RackFrame {
  const frame: RackFrame = { objects: [], disposables: [] };
  const w = rack.width ?? 0;
  const h = rack.height ?? 0;
  const d = frameDepth(rack);
  const b = FRAME_BOARD;
  const items: number[][] = [];
  for (let i = 0; i <= h; i++) items.push([0, h / 2 - i, 0, w + b, b, d]);
  for (let i = 0; i <= w; i++) items.push([-w / 2 + i, 0, 0, b, h + b, d]);
  boxes(items, mat.wood, frame);
  boxes([[0, 0, -d / 2, w + b, h + b, 0.04]], mat.backWood, frame);
  return frame;
}

/** Posts at the corners (and every few columns), two rails under every row and one on top; no back, no dividers. */
function openFrame(rack: RackShape, mat: FrameMaterials): RackFrame {
  const frame: RackFrame = { objects: [], disposables: [] };
  const w = rack.width ?? 0;
  const h = rack.height ?? 0;
  const d = frameDepth(rack);
  const post = 0.14;
  const rail = 0.1;
  const items: number[][] = [];
  const postXs = new Set<number>([-w / 2, w / 2]);
  for (let c = 4; c < w; c += 4) postXs.add(-w / 2 + c);
  for (const x of postXs) {
    for (const z of [d / 2 - post / 2, -d / 2 + post / 2]) items.push([x, 0, z, post, h + rail, post]);
  }
  for (let i = 0; i <= h; i++) {
    const y = h / 2 - i;
    // Front and back rail carry the bottle (neck rests on the front one, the base on the back one): the back rail
    // sits at the very back, under the base, so no base hangs out behind it.
    for (const z of [d / 2 - 0.35, -d / 2 + 0.2]) items.push([0, y, z, w + post, rail, rail * 1.4]);
  }
  // Side braces along the depth at the bottom and the top.
  for (const x of postXs) for (const y of [-h / 2, h / 2]) items.push([x, y, 0, post * 0.8, rail, d]);
  boxes(items, mat.lightWood, frame);
  return frame;
}

/** Thin dark metal: corner posts, wires along the depth between the columns and front/back bars under every row. */
function metalFrame(rack: RackShape, mat: FrameMaterials): RackFrame {
  const frame: RackFrame = { objects: [], disposables: [] };
  const w = rack.width ?? 0;
  const h = rack.height ?? 0;
  const d = frameDepth(rack);
  const t = 0.035;
  const items: number[][] = [];
  for (const x of [-w / 2, w / 2]) for (const z of [d / 2, -d / 2]) items.push([x, 0, z, t * 2, h + t, t * 2]);
  for (let i = 0; i <= h; i++) {
    const y = h / 2 - i;
    for (const z of [d / 2, d / 2 - 0.5, -d / 2]) items.push([0, y, z, w, t, t]);
    // Wires between the columns: each bottle lies in a channel of two wires.
    for (let c = 0; c <= w; c++) items.push([-w / 2 + c, y, 0, t, t, d]);
  }
  boxes(items, mat.metal, frame);
  return frame;
}

/**
 * The front part of a lying barrel, cut off just deep enough for a bottle: open at the front, staves that widen
 * toward the belly at the back, iron hoops, a closed back wall and a shelf board.
 */
function barrelFrame(rack: RackShape, mat: FrameMaterials): RackFrame {
  const frame: RackFrame = { objects: [], disposables: [] };
  const inner = barrelInnerDiameterCm(rack.barrelSize ?? 'Small') / 2 / CELL_CM;
  const outer = rackWidthCm(rack) / 2 / CELL_CM;
  const length = BARREL_DEPTH_CM / CELL_CM;
  const stave = STAVE_CM / CELL_CM;
  // The piece is cut from a whole barrel of FULL_BARREL_CM: t runs over the whole barrel (0 = back end, 1 = front end,
  // 0.5 = belly); the piece covers its front part. Radius of the staves' inside: `inner` at the open front.
  const bulge = Math.max(0, outer - inner - stave);
  const t0 = 1 - BARREL_DEPTH_CM / FULL_BARREL_CM;
  const insideAt = (u: number) => {
    const s = 2 * (t0 + u * (1 - t0)) - 1;
    return inner + bulge * (1 - s * s);
  };

  // Staves: the outer skin bulges in the middle; 28 segments with flat shading read as separate staves.
  const profile: Vector2[] = [];
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    profile.push(new Vector2(insideAt(t) + stave, t * length - length / 2));
  }
  const skin = new LatheGeometry(profile, 28);
  skin.rotateX(Math.PI / 2);
  const skinMesh = new Mesh(skin, mat.barrel);
  // Inside wall (the staves seen from the opening).
  const wall = new LatheGeometry(
    Array.from({ length: steps + 1 }, (_, i) => new Vector2(insideAt(i / steps), (i / steps) * length - length / 2)),
    28,
  );
  wall.rotateX(Math.PI / 2);
  const wallMesh = new Mesh(wall, mat.barrel);
  // Front rim: a ring that closes the gap between inside and outside.
  const rimGeometry = new TorusGeometry(inner + STAVE_CM / CELL_CM / 2, STAVE_CM / CELL_CM / 2, 6, 28);
  const rim = new Mesh(rimGeometry, mat.barrel);
  rim.position.z = length / 2;
  // Back head.
  const head = new CircleGeometry(insideAt(0), 28);
  const headMesh = new Mesh(head, mat.barrelInside);
  headMesh.position.z = -length / 2 + 0.02;

  // Hoops: one near the front, one further back.
  const hoops: Mesh[] = [];
  const hoopGeometries: BufferGeometry[] = [];
  for (const t of [0.3, 0.88]) {
    const radius = insideAt(t) + stave + 0.015;
    const g = new TorusGeometry(radius, 0.035, 6, 32);
    const hoop = new Mesh(g, mat.hoop);
    hoop.position.z = t * length - length / 2;
    hoops.push(hoop);
    hoopGeometries.push(g);
  }

  // Shelf board across the middle, as deep as the barrel.
  const shelf = new BoxGeometry(inner * 2, SHELF_CM / CELL_CM, length - 0.04);
  const shelfMesh = new Mesh(shelf, mat.wood);

  frame.objects.push(skinMesh, wallMesh, rim, headMesh, ...hoops, shelfMesh);
  frame.disposables.push(skin, wall, rimGeometry, head, shelf, ...hoopGeometries);
  return frame;
}

/** Height of the rack in rack units (frame included). */
export function frameHeight(rack: RackShape): number {
  return isBarrel(rack) ? rackHeightCm(rack) / CELL_CM : (rack.height ?? 0) + FRAME_BOARD;
}
