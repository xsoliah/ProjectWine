import {
  Box3,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LatheGeometry,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Ray,
  Raycaster,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from 'three';
import {
  BOTTLE_FORM_SPECS,
  BOTTLE_LENGTH,
  capsuleDimensions,
  formBodyRadius,
  lathePoints,
  rackBottleScale,
  resolveForm,
  smoothWall,
  standardShape,
} from '../core/bottle';
import { GlassTint } from '../core/glass-tint';
import { ImageCache } from '../core/images';
import { BottleForm, Rack, RackSlot } from '../core/models';
import { cellFromIndex, cellIndex } from '../core/racks';
import { containsSlot, isBarrel, pulledX, rowWidth, slotCenter, slotSize } from '../core/rack-types';
import { FrameMaterials, buildRackFrame, frameDepth, frameHeight } from './rack-frame';
import {
  ATLAS_SIZE,
  backClearShift,
  CAPSULE_BY_TYPE,
  CLEAR_GLASS,
  LabelAtlas,
  PULL_DISTANCE,
  PULL_PITCH,
  TILE_COUNT,
  TINTED_GLASS,
  uprightCenterY,
  glassColor,
  isClearGlass,
  slidePose,
  wineColor,
} from './rack-3d-look';
import { hasSparklingModel, sparklingGlassPoints, sparklingParts } from './sparkling-bottle';
import { wineGeometry } from './wine-fill';

/** One slot is 1 x 1 unit; a Bordeaux bottle is about 4 times as long as it is wide. */
export const RACK_CELL = 1;
/** Depth of the rack in rack units (front at +DEPTH/2). */
export const RACK_DEPTH = 3.2;
export const RACK_BOARD = 0.06;
/** How far an upright pulled-out bottle reaches above/below its row. */
export const PULL_OVERHANG = 1.15;
/** Width of the hit box of a pulled-out bottle, in rack units (times its scale). */
const BOTTLE_HIT_WIDTH = 0.8;

const FORMS = Object.keys(BOTTLE_FORM_SPECS) as BottleForm[];

/**
 * A bottle as a surface of revolution (straight body, shoulders, neck, lip) of the given form.
 * Built along +Y with the base at 0, then turned so the neck points to the viewer (+Z) and centred.
 */
function bottleBody(form: BottleForm): BufferGeometry {
  const outline = glassOutline(form);
  const geometry = new LatheGeometry(outline.map(([r, y]) => new Vector2(r, y)), 20);
  geometry.translate(0, -BOTTLE_LENGTH / 2, 0);
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

/** Outline of the glass of a form as [radius, height] pairs in rack units (sparkling wine with its punt). */
function glassOutline(form: BottleForm): [number, number][] {
  const wall = smoothWall(BOTTLE_FORM_SPECS[form].wall);
  return hasSparklingModel(form) ? sparklingGlassPoints(wall, BOTTLE_LENGTH) : lathePoints(wall);
}

/** The simulated wine of a form, turned like the bottle body. */
function wineBody(form: BottleForm): BufferGeometry {
  const geometry = wineGeometry(glassOutline(form), BOTTLE_LENGTH, 20);
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

/** Foil capsule over the neck (a slightly tapering cylinder; long on sparkling wine bottles). */
function capsule(form: BottleForm): BufferGeometry {
  const foil = capsuleDimensions(standardShape('Red', form), form);
  const length = (foil.top - foil.start) * BOTTLE_LENGTH;
  const geometry = new CylinderGeometry(foil.topRadius * BOTTLE_LENGTH, foil.bottomRadius * BOTTLE_LENGTH, length, 16);
  geometry.translate(0, ((foil.top + foil.start) / 2) * BOTTLE_LENGTH - BOTTLE_LENGTH / 2, 0);
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

/** Foil, wire cage and cork of the sparkling wine model, turned like the other rack geometries. */
function sparklingRackParts(form: BottleForm): { foil: BufferGeometry; wire: BufferGeometry; cork: BufferGeometry } | null {
  if (!hasSparklingModel(form)) return null;
  const parts = sparklingParts(standardShape('Sparkling', form), BOTTLE_LENGTH);
  for (const geometry of [parts.foil, parts.wire, parts.cork]) geometry.rotateX(Math.PI / 2);
  return parts;
}

/** Slightly curved label on top of the bottle body (the side that faces the viewer once the rolled bottle stands upright). */
function labelPatch(form: BottleForm): BufferGeometry {
  const arc = (110 * Math.PI) / 180;
  const radius = formBodyRadius(form) + 0.004;
  const geometry = new CylinderGeometry(radius, radius, 1.0, 16, 1, true, Math.PI - arc / 2, arc);
  geometry.translate(0, 0.95 - BOTTLE_LENGTH / 2, 0);
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

interface FormGeometries {
  bottle: BufferGeometry;
  wine: BufferGeometry;
  capsule: BufferGeometry;
  label: BufferGeometry;
  wire?: BufferGeometry;
  cork?: BufferGeometry;
}

/**
 * Geometries, materials and the label atlas shared by all racks of one scene. `onChange` is called when a label image
 * has loaded, so the scene can render again.
 */
export class RackKit {
  readonly formGeometries = new Map<BottleForm, FormGeometries>(
    FORMS.map((form) => {
      const sparkling = sparklingRackParts(form);
      return [form, { bottle: bottleBody(form), wine: wineBody(form), capsule: sparkling?.foil ?? capsule(form), label: labelPatch(form), wire: sparkling?.wire, cork: sparkling?.cork }];
    }),
  );
  readonly wireMaterial = new MeshStandardMaterial({ color: '#b8a77a', roughness: 0.35, metalness: 0.8 });
  readonly corkMaterial = new MeshStandardMaterial({ color: '#c9a577', roughness: 0.9, metalness: 0 });
  /** Translucent glass of all types but white, so the simulated wine inside shows through it. */
  readonly glass = new MeshStandardMaterial({
    roughness: TINTED_GLASS.roughness,
    metalness: 0,
    envMapIntensity: TINTED_GLASS.envMapIntensity,
    transparent: true,
    opacity: TINTED_GLASS.opacity,
    depthWrite: false,
    side: DoubleSide,
  });
  readonly wineMaterial = new MeshStandardMaterial({ roughness: 0.25, metalness: 0 });
  readonly clearGlass = new MeshStandardMaterial({
    roughness: CLEAR_GLASS.roughness,
    metalness: 0,
    envMapIntensity: CLEAR_GLASS.envMapIntensity,
    transparent: true,
    opacity: CLEAR_GLASS.opacity,
    depthWrite: false,
    side: DoubleSide,
  });
  readonly foil = new MeshStandardMaterial({ roughness: 0.4, metalness: 0.6 });
  readonly wood = new MeshStandardMaterial({ color: '#8b5e34', roughness: 0.8 });
  readonly backWood = new MeshStandardMaterial({ color: '#5c3b21', roughness: 0.9 });
  readonly hitMaterial = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  readonly highlightMaterial = new MeshBasicMaterial({ color: '#e8c255' });
  /** Materials of the rack frames (wood, metal, barrel). */
  readonly frame = new FrameMaterials();
  private readonly atlasCanvas = document.createElement('canvas');
  private readonly atlas = new LabelAtlas();
  private readonly atlasTexture = new CanvasTexture(this.atlasCanvas);
  readonly labelMaterial = new MeshStandardMaterial({ map: this.atlasTexture, roughness: 0.85, metalness: 0 });
  private disposed = false;

  constructor(
    private readonly images: ImageCache,
    private readonly onChange: () => void,
  ) {
    this.atlasCanvas.width = this.atlasCanvas.height = ATLAS_SIZE;
    this.atlasTexture.colorSpace = SRGBColorSpace;
    this.atlasTexture.anisotropy = 16; // three.js caps it at what the GPU supports
    this.paintNeutralLabel();
    this.patchLabelShader();
  }

  /** Atlas rectangle of a wine's label (neutral label until the image has loaded, or when it fails). */
  labelRect(imageId: string | null | undefined): [number, number, number, number] {
    const { tile, isNew } = this.atlas.assign(imageId);
    if (isNew && imageId) void this.loadLabel(imageId, tile);
    return LabelAtlas.uvRect(tile);
  }

  private paintNeutralLabel(): void {
    const g = this.atlasCanvas.getContext('2d')!;
    const r = LabelAtlas.rect(0);
    g.fillStyle = '#efe6d2';
    g.fillRect(r.x, r.y, r.width, r.height);
    g.strokeStyle = '#b9a77f';
    const inner = LabelAtlas.inner(0);
    g.lineWidth = 4;
    g.strokeRect(inner.x + 10, inner.y + 10, inner.width - 20, inner.height - 20);
    // Every other tile starts out as the neutral label until its image has loaded.
    for (let tile = 1; tile < TILE_COUNT; tile++) {
      const t = LabelAtlas.rect(tile);
      g.drawImage(this.atlasCanvas, r.x, r.y, r.width, r.height, t.x, t.y, t.width, t.height);
    }
    this.atlasTexture.needsUpdate = true;
  }

  private async loadLabel(imageId: string, tile: number): Promise<void> {
    try {
      const url = await this.images.url(imageId);
      const image = new Image();
      image.src = url;
      await image.decode();
      if (this.disposed) return;
      const g = this.atlasCanvas.getContext('2d')!;
      // Stretched over the whole tile first (fills the gutter with the label's edge colours), then into its place.
      const r = LabelAtlas.rect(tile);
      g.drawImage(image, r.x, r.y, r.width, r.height);
      const inner = LabelAtlas.inner(tile);
      g.drawImage(image, inner.x, inner.y, inner.width, inner.height);
      this.atlasTexture.needsUpdate = true;
      this.onChange();
    } catch {
      // The tile keeps the neutral label.
    }
  }

  /** Per-instance atlas rectangle (attribute `labelRect`) applied to the label's own UVs. */
  private patchLabelShader(): void {
    this.labelMaterial.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 labelRect;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = labelRect.xy + uv * labelRect.zw;\n#endif');
    };
  }

  dispose(): void {
    this.disposed = true;
    for (const geometries of this.formGeometries.values()) {
      geometries.bottle.dispose();
      geometries.wine.dispose();
      geometries.capsule.dispose();
      geometries.label.dispose();
      geometries.wire?.dispose();
      geometries.cork?.dispose();
    }
    this.frame.dispose();
    for (const item of [this.glass, this.clearGlass, this.wineMaterial, this.foil, this.wireMaterial, this.corkMaterial, this.labelMaterial, this.atlasTexture, this.wood, this.backWood, this.hitMaterial, this.highlightMaterial]) {
      item.dispose();
    }
  }
}

/** Instanced meshes of one bottle form; the instances are the slots whose wine has this form. */
interface FormMeshes {
  /** The simulated wine inside each bottle, coloured by the wine type. */
  wine: InstancedMesh;
  bottles: InstancedMesh;
  /** Same bottles in see-through glass (white wine): a slot is in exactly one of the two, the other gets an empty matrix. */
  clear: InstancedMesh;
  capsules: InstancedMesh;
  labels: InstancedMesh;
  /** Wire cage and cork of the sparkling wine model; other forms have none. */
  extras: InstancedMesh[];
  /** Per-instance label rectangle; its own attribute per rack (the label geometry is shared). */
  labelRects: InstancedBufferAttribute;
  /** The label geometry of this rack (a clone sharing the buffers, with its own `labelRect` attribute). */
  labelGeometry: BufferGeometry;
}

/** Which form mesh, which instance and which size a slot's bottle has. */
interface Placement {
  form: BottleForm;
  index: number;
  scale: number;
}

/**
 * One rack with detailed bottles (forms, glass, labels) as a three.js group in rack units: centred on the origin,
 * front toward +Z, row 1 at the top. Tapping a row pulls its bottles out (they roll and stand up); the owner advances
 * the animation with `step()` and renders.
 */
export class RackModel extends Group {
  private built: { key: string; forms: Map<BottleForm, FormMeshes>; hits: InstancedMesh; highlight: InstancedMesh; disposables: (BufferGeometry | Material)[]; objects: Mesh[] } | null = null;
  /** Pull-out progress (0 = in the shelf, 1 = fully out) of every row that is not at rest. */
  private readonly pull = new Map<number, number>();
  private pullTarget: number | null = null;
  private current: Rack | null = null;
  private placements: Placement[] = [];
  private readonly emptyMatrix = new Matrix4().makeScale(0, 0, 0);
  private readonly position0 = new Vector3();
  private readonly rotation0 = new Quaternion();
  private readonly unit = new Vector3(1, 1, 1);
  private readonly axisX = new Vector3(1, 0, 0);
  private readonly axisZ = new Vector3(0, 0, 1);
  private readonly rollRotation = new Quaternion();
  private readonly slotMatrix = new Matrix4();

  constructor(private readonly kit: RackKit) {
    super();
  }

  /** The rack last given to `sync`. */
  get rack(): Rack | null {
    return this.current;
  }

  /** The selected row (heading out), or null. */
  get selectedRow(): number | null {
    return this.pullTarget;
  }

  /** Whether the selected row stands fully pulled out. */
  rowIsOut(row: number): boolean {
    return this.pullTarget === row && (this.pull.get(row) ?? 0) >= 1;
  }

  /** Whether a row is still sliding. */
  get animating(): boolean {
    for (const [row, value] of this.pull) {
      if (value !== (row === this.pullTarget ? 1 : 0)) return true;
    }
    return false;
  }

  /**
   * Rebuilds the frame when the size changed, then places bottles, labels and the row highlight. `instant` puts the
   * rows at their end position without sliding (reduced motion). Returns true when the frame was rebuilt.
   */
  sync(rack: Rack, selectedRow: number | null, tint: GlassTint, instant: boolean): boolean {
    const key = `${rack.id}:${rack.height}x${rack.width}:${rack.type ?? 'Closed'}:${rack.barrelSize ?? ''}`;
    const rebuilt = this.built?.key !== key;
    if (rebuilt) {
      this.build(rack, key);
      this.pull.clear();
    }
    const built = this.built!;
    this.current = rack;

    // A row that is neither selected nor in motion is at rest; the selected row heads for 1.
    if (selectedRow !== null && !this.pull.has(selectedRow)) this.pull.set(selectedRow, 0);
    this.pullTarget = selectedRow;
    if (instant) {
      for (const row of [...this.pull.keys()]) this.pull.set(row, row === selectedRow ? 1 : 0);
    }

    const color = new Color();
    const counts = new Map<BottleForm, number>(FORMS.map((form) => [form, 0]));
    this.placements = rack.slots.map((slot) => {
      const form = resolveForm(slot.wine.bottleForm, slot.wine.type);
      const index = counts.get(form)!;
      counts.set(form, index + 1);
      return { form, index, scale: rackBottleScale(slot.wine.bottleSizeMl) };
    });
    rack.slots.forEach((slot, i) => {
      const { form, index } = this.placements[i];
      const meshes = built.forms.get(form)!;
      color.set(glassColor(slot.wine.type, tint));
      meshes.bottles.setColorAt(index, color);
      meshes.clear.setColorAt(index, color);
      meshes.wine.setColorAt(index, color.set(wineColor(slot.wine.type)));
      color.set(CAPSULE_BY_TYPE[slot.wine.type] ?? CAPSULE_BY_TYPE.Other);
      meshes.capsules.setColorAt(index, color);
      (meshes.labelRects.array as Float32Array).set(this.kit.labelRect(slot.wine.labelImageId), index * 4);
      this.placeSlot(rack, built, i, slot, this.pull.get(slot.row) ?? 0);
    });
    for (const [form, meshes] of built.forms) {
      for (const mesh of [meshes.wine, meshes.bottles, meshes.clear, meshes.capsules, meshes.labels, ...meshes.extras]) {
        mesh.count = counts.get(form)!;
        mesh.instanceMatrix.needsUpdate = true;
      }
      meshes.labelRects.needsUpdate = true;
      for (const mesh of [meshes.wine, meshes.bottles, meshes.clear, meshes.capsules]) {
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }

    built.highlight.visible = selectedRow !== null;
    if (selectedRow !== null) this.placeHighlight(rack, built.highlight, selectedRow);
    this.applyPull();
    return rebuilt;
  }

  /** Advances the sliding rows by `step` (share of the full slide); returns true while a row is still moving. */
  step(step: number): boolean {
    for (const [row, value] of this.pull) {
      const target = row === this.pullTarget ? 1 : 0;
      this.pull.set(row, value < target ? Math.min(target, value + step) : Math.max(target, value - step));
    }
    this.applyPull();
    return this.animating;
  }

  /** Centre of a slot in rack units. */
  cellCenter(row: number, column: number): { x: number; y: number } {
    return slotCenter(this.current!, row, column);
  }

  /** Where a pulled-out, standing bottle is (rack units): x spread out in a barrel, z shifted to the barrel's front. */
  pulledCenter(row: number, column: number): { x: number; y: number; zShift: number; floorY: number } {
    const rack = this.current!;
    return { x: pulledX(rack, row, column), y: this.cellCenter(row, column).y, zShift: this.frontShift, floorY: -frameHeight(rack) / 2 };
  }

  /** How far the bottles sit in front of the middle of the frame (a barrel is deeper than a rack). */
  get frontShift(): number {
    return this.current ? (frameDepth(this.current) - RACK_DEPTH) / 2 : 0;
  }

  /** Gold frame around the front of the selected row (or barrel layer). */
  private placeHighlight(rack: Rack, highlight: InstancedMesh, row: number): void {
    const size = slotSize(rack);
    const width = rowWidth(rack, row) * size;
    const y = this.cellCenter(row, 1).y;
    const z = frameDepth(rack) / 2 + 0.04;
    const bar = 0.07;
    const parts: [number, number, number, number][] = [
      [0, y + size / 2, width + 2 * bar, bar],
      [0, y - size / 2, width + 2 * bar, bar],
      [-width / 2, y, bar, size],
      [width / 2, y, bar, size],
    ];
    const m = new Matrix4();
    parts.forEach(([x, py, sx, sy], i) => highlight.setMatrixAt(i, m.makeTranslation(x, py, z).multiply(new Matrix4().makeScale(sx, sy, bar))));
    highlight.instanceMatrix.needsUpdate = true;
  }

  /** Row of the slot under the ray (also free slots), or null. */
  hitRow(raycaster: Raycaster): number | null {
    if (!this.built || !this.current) return null;
    const hit = raycaster.intersectObject(this.built.hits, false)[0];
    return hit?.instanceId === undefined ? null : cellFromIndex(hit.instanceId, this.current.width).row;
  }

  /** World distance to the nearest part of the rack frame under the ray, or Infinity. */
  hitDistance(raycaster: Raycaster): number {
    if (!this.built) return Infinity;
    return raycaster.intersectObject(this.built.hits, false)[0]?.distance ?? Infinity;
  }

  /**
   * The pulled-out bottle of the selected row under the ray, if any (boxes around the upright bottles), with the
   * world distance to it.
   */
  hitBottle(ray: Ray): { slot: RackSlot; distance: number } | null {
    const row = this.pullTarget;
    const rack = this.current;
    if (row === null || !rack || (this.pull.get(row) ?? 0) < 1) return null;
    this.updateWorldMatrix(true, false);
    const local = ray.clone().applyMatrix4(this.matrixWorld.clone().invert());
    const box = new Box3();
    const point = new Vector3();
    let best: RackSlot | null = null;
    let bestPoint: Vector3 | null = null;
    let bestDistance = Infinity;
    for (const slot of rack.slots) {
      if (slot.row !== row) continue;
      const { y } = this.cellCenter(slot.row, slot.column);
      const x = pulledX(rack, slot.row, slot.column);
      const scale = rackBottleScale(slot.wine.bottleSizeMl);
      const halfWidth = (BOTTLE_HIT_WIDTH * scale) / 2;
      const halfHeight = (BOTTLE_LENGTH * scale) / 2;
      const centerY = uprightCenterY(y, scale, -frameHeight(rack) / 2);
      const front = PULL_DISTANCE + this.frontShift + backClearShift(scale, frameDepth(rack), this.frontShift);
      box.min.set(x - halfWidth, centerY - halfHeight, front - halfWidth);
      box.max.set(x + halfWidth, centerY + halfHeight, front + halfWidth);
      if (!local.intersectBox(box, point)) continue;
      const distance = point.distanceToSquared(local.origin);
      if (distance < bestDistance) {
        best = slot;
        bestDistance = distance;
        bestPoint = point.clone();
      }
    }
    if (!best || !bestPoint) return null;
    return { slot: best, distance: bestPoint.applyMatrix4(this.matrixWorld).distanceTo(ray.origin) };
  }

  /** Writes the pose of one bottle (with capsule and label): lying in its slot, or pulled out, rolled and standing by `progress`. */
  private placeSlot(rack: Rack, built: NonNullable<RackModel['built']>, i: number, slot: RackSlot, progress: number): void {
    const { x, y } = this.cellCenter(slot.row, slot.column);
    const pose = slidePose(progress);
    const { form, index, scale } = this.placements[i];
    // The bottle is scaled around its middle: it rests on the board with its own (scaled) radius.
    const lyingY = isBarrel(rack)
      ? y - slotSize(rack) / 2 + formBodyRadius(form) * scale
      : y - RACK_CELL / 2 + RACK_BOARD / 2 + formBodyRadius(form) * scale;
    const standingY = uprightCenterY(y, scale, -frameHeight(rack) / 2);
    const stood = pose.pitch / PULL_PITCH;
    // Barrel bottles lie close together; once out and standing they move apart so they do not touch.
    const outX = x + (pulledX(rack, slot.row, slot.column) - x) * Math.min(1, progress * 1.5);
    const back = backClearShift(scale, frameDepth(rack), this.frontShift);
    this.position0.set(outX, lyingY + (standingY - lyingY) * stood, pose.z + this.frontShift + back);
    // First roll around the long axis (label from top to bottom), then stand up: Rx(-pitch) · Rz(roll).
    this.rollRotation.setFromAxisAngle(this.axisZ, pose.roll);
    this.rotation0.setFromAxisAngle(this.axisX, -pose.pitch).multiply(this.rollRotation);
    this.slotMatrix.compose(this.position0, this.rotation0, this.unit.setScalar(scale));
    const meshes = built.forms.get(form)!;
    const clear = isClearGlass(slot.wine.type);
    meshes.wine.setMatrixAt(index, this.slotMatrix);
    meshes.bottles.setMatrixAt(index, clear ? this.emptyMatrix : this.slotMatrix);
    meshes.clear.setMatrixAt(index, clear ? this.slotMatrix : this.emptyMatrix);
    meshes.capsules.setMatrixAt(index, this.slotMatrix);
    meshes.labels.setMatrixAt(index, this.slotMatrix);
    for (const extra of meshes.extras) extra.setMatrixAt(index, this.slotMatrix);
  }

  /** Rewrites the matrices of the rows in motion and drops rows that are back at rest. */
  private applyPull(): void {
    const rack = this.current;
    const built = this.built;
    if (!rack || !built) return;
    rack.slots.forEach((slot, i) => {
      const progress = this.pull.get(slot.row);
      if (progress !== undefined) this.placeSlot(rack, built, i, slot, progress);
    });
    for (const meshes of built.forms.values()) {
      for (const mesh of [meshes.wine, meshes.bottles, meshes.clear, meshes.capsules, meshes.labels, ...meshes.extras]) mesh.instanceMatrix.needsUpdate = true;
    }
    for (const [row, value] of this.pull) {
      if (value === 0 && row !== this.pullTarget) this.pull.delete(row);
    }
  }

  private build(rack: Rack, key: string): void {
    this.clearBuilt();
    const kit = this.kit;
    const capacity = rack.height * rack.width;
    const matrix = new Matrix4();
    const disposables: (BufferGeometry | Material)[] = [];
    const objects: Mesh[] = [];
    this.current = rack;

    // The frame depends on the rack type (closed, open, metal, barrel).
    const frame = buildRackFrame(rack, kit.frame);

    // Invisible box per slot: the tap target, also for free slots. Instance index = cellIndex(row, column);
    // places that do not exist (outside a barrel layer) get an empty box.
    const size = slotSize(rack);
    const hitGeometry = new BoxGeometry(size, size, RACK_DEPTH);
    const hits = new InstancedMesh(hitGeometry, kit.hitMaterial, capacity);
    for (let row = 1; row <= rack.height; row++) {
      for (let column = 1; column <= rack.width; column++) {
        const index = cellIndex(row, column, rack.width);
        if (!containsSlot(rack, row, column)) {
          hits.setMatrixAt(index, this.emptyMatrix);
          continue;
        }
        const { x, y } = this.cellCenter(row, column);
        hits.setMatrixAt(index, matrix.makeTranslation(x, y, this.frontShift));
      }
    }
    hits.computeBoundingSphere();

    // One set of meshes per bottle form, each with room for every slot (a rack may hold only one form).
    const forms = new Map<BottleForm, FormMeshes>();
    const bottleMeshes: Mesh[] = [];
    for (const form of FORMS) {
      const geometries = kit.formGeometries.get(form)!;
      const wine = new InstancedMesh(geometries.wine, kit.wineMaterial, capacity);
      wine.setColorAt(0, new Color('#ffffff'));
      const bottles = new InstancedMesh(geometries.bottle, kit.glass, capacity);
      bottles.setColorAt(0, new Color('#ffffff'));
      bottles.renderOrder = 1; // translucent glass: after the opaque wine inside it
      const clear = new InstancedMesh(geometries.bottle, kit.clearGlass, capacity);
      clear.setColorAt(0, new Color('#ffffff'));
      clear.renderOrder = 1; // after the opaque meshes, so the glass shows what is behind it
      const capsules = new InstancedMesh(geometries.capsule, kit.foil, capacity);
      capsules.setColorAt(0, new Color('#ffffff'));
      // Each rack needs its own label rectangles, so it gets its own geometry object sharing the label's buffers.
      const labelGeometry = new BufferGeometry();
      for (const [name, attribute] of Object.entries(geometries.label.attributes)) labelGeometry.setAttribute(name, attribute);
      labelGeometry.setIndex(geometries.label.index);
      const labelRects = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
      labelGeometry.setAttribute('labelRect', labelRects);
      const labels = new InstancedMesh(labelGeometry, kit.labelMaterial, capacity);
      // Instances move when a row is pulled out, so the bounding spheres computed from the first pose would be wrong.
      const extras: InstancedMesh[] = [];
      if (geometries.wire) extras.push(new InstancedMesh(geometries.wire, kit.wireMaterial, capacity));
      if (geometries.cork) extras.push(new InstancedMesh(geometries.cork, kit.corkMaterial, capacity));
      for (const mesh of [wine, bottles, clear, capsules, labels, ...extras]) {
        mesh.frustumCulled = false;
        mesh.count = 0;
      }
      forms.set(form, { wine, bottles, clear, capsules, labels, extras, labelRects, labelGeometry });
      bottleMeshes.push(wine, bottles, clear, labels, capsules, ...extras);
    }

    // Row highlight: a gold frame around the front of the row (does not tint the bottles).
    const highlightGeometry = new BoxGeometry(1, 1, 1);
    const highlight = new InstancedMesh(highlightGeometry, kit.highlightMaterial, 4);
    highlight.frustumCulled = false;
    highlight.visible = false;

    for (const object of [...frame.objects, hits, ...bottleMeshes, highlight] as Mesh[]) {
      this.add(object);
      objects.push(object);
    }
    // Only the per-rack label geometry object is disposed (its buffers belong to the kit).
    disposables.push(...frame.disposables, hitGeometry, highlightGeometry);
    this.built = { key, forms, hits, highlight, disposables, objects };
  }

  private clearBuilt(): void {
    if (!this.built) return;
    for (const object of this.built.objects) {
      this.remove(object);
      if (object instanceof InstancedMesh) object.dispose();
    }
    for (const item of this.built.disposables) item.dispose();
    // The label geometry shares the kit's buffers: detach them first, so disposing frees only this rack's rectangles.
    for (const meshes of this.built.forms.values()) {
      for (const name of Object.keys(meshes.labelGeometry.attributes)) {
        if (name !== 'labelRect') meshes.labelGeometry.deleteAttribute(name);
      }
      meshes.labelGeometry.setIndex(null);
      meshes.labelGeometry.dispose();
    }
    this.built = null;
  }

  dispose(): void {
    this.clearBuilt();
    this.current = null;
  }
}
