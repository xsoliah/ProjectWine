import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  EdgesGeometry,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PMREMGenerator,
  PerspectiveCamera,
  Plane,
  Quaternion,
  PlaneGeometry,
  Raycaster,
  Scene,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { rackBottleScale } from '../core/bottle';
import {
  CELL_CM,
  CellarRoom,
  DOOR_WIDTH_CM,
  RACK_DEPTH_CM,
  RackPlacement,
  Rect,
  RoomDoor,
  RoomRack,
  checkFit,
  doorHeight,
  footprint,
  projectToWall,
  snapPosition,
} from '../core/cellar-room';
import { GlassTint } from '../core/glass-tint';
import { GlassTintService } from '../core/glass-tint.service';
import { ImageCache } from '../core/images';
import { Rack, RackSlot } from '../core/models';
import { BottleSheet, SheetDetails } from './bottle-sheet';
import {
  EYE_HEIGHT_CM,
  NEAR_CM,
  WALK_RAMP_S,
  WALK_SPEED_CM_PER_S,
  WalkPoint,
  WalkPose,
  detailedRacks,
  lastFreePoint,
  nearestFree,
  pitchToRack,
  rackAhead,
  rackDistance,
  resolveWalk,
  rowViewPose,
  standInFront,
  startPose,
  walkDelta,
  walkObstacles,
  yawFromDirection,
  yawToward,
} from './cellar-room-walk';
import { Icon } from './icon';
import {
  FOCUS_DURATION_MS,
  FOCUS_INSET,
  NEIGHBOR_DURATION_MS,
  PULL_DURATION_MS,
  focusDistance,
  focusKeyAction,
  focusTarget,
  glassColor,
  neighborSlot,
  rowPosition,
  tapAction,
} from './rack-3d-look';
import { RackKit, RackModel } from './rack-model';
import { FrameMaterials, buildRackFrame, frameHeight } from './rack-frame';
import { isBarrel, rackDepthCm, rackHeightCm, rackWidthCm, rowAtHeight, rowWidth, slotCenter } from '../core/rack-types';
import { allowsArrange } from './read-only';

/** Live state of a rack being dragged in the arrange mode. */
export interface DragInfo {
  id: string;
  x: number;
  z: number;
  valid: boolean;
  reason: string | null;
}

/** How the room is looked at: from above (turn and zoom) or walking through it at eye level. */
export type RoomView = 'overview' | 'walk';

/** A slot whose actions were asked for from the description sheet. */
export interface RoomSlotAction {
  rack: Rack;
  slot: RackSlot;
}

const IDENTITY = new Quaternion();
const CM = 0.01;
const CELL = CELL_CM * CM;
const BOARD = 0.02;
const BOTTLE_LENGTH = 0.3;
const BOTTLE_RADIUS = 0.037;
const WALL = 0.06;
const TAP_TOLERANCE = 6;
const FLY_MS = 450;
const WALK_FLY_MS = 600;
/** Turning the view by dragging: radians per pixel. */
const LOOK_SPEED = 0.005;
/** Looking up/down at most this far (never over the head). */
const MAX_PITCH = 1.25;
/** Vertical field of view: narrow for the overview, wide at eye level so that the floor and low racks are in view. */
const OVERVIEW_FOV = 40;
const WALK_FOV = 65;
/** The walking camera looks slightly down by default (racks stand below eye level). */
const WALK_PITCH = -0.3;
/** Horizontal swipe (px, within SWIPE_MAX_MS) that moves to the neighbouring bottle while a bottle is focused. */
const SWIPE_MIN = 40;
const SWIPE_MAX_MS = 500;
/** Radius (px) of the joystick's travel. */
const JOYSTICK_RADIUS = 44;
const COLOR_SELECTED = '#e8c255';
const COLOR_VALID = '#3f9d52';
const COLOR_INVALID = '#d64541';
const WALK_KEYS: Record<string, [number, number]> = {
  w: [1, 0],
  W: [1, 0],
  ArrowUp: [1, 0],
  s: [-1, 0],
  S: [-1, 0],
  ArrowDown: [-1, 0],
  a: [0, -1],
  A: [0, -1],
  d: [0, 1],
  D: [0, 1],
};
/** Turn keys: direction of the yaw change (positive yaw turns left). */
const TURN_KEYS: Record<string, number> = { ArrowLeft: 1, ArrowRight: -1 };
/** Turning speed of the arrow keys: a quarter turn per second. */
const TURN_SPEED_RAD_PER_S = Math.PI / 2;

interface RackNode {
  key: string;
  group: Group;
  hit: Mesh;
  instanced: InstancedMesh[];
  /** Geometries of the type-dependent frame. */
  disposables: { dispose(): void }[];
}

interface Walls {
  meshes: { mesh: Mesh; outward: Vector3 }[];
  objects: Object3D[];
  disposables: (BufferGeometry | Material)[];
  key: string;
  /** The door leaf; dragged in the arrange mode. */
  doorLeaf: Mesh | null;
}

/** Camera as position, orientation and the share of the view covered at the bottom (description sheet). */
interface CameraState {
  position: Vector3;
  quaternion: Quaternion;
  inset: number;
  /** Vertical field of view; kept as it is when missing. */
  fov?: number;
}

/** Full rack data of a placed rack, loaded for the detailed bottles. */
type RackEntry = { status: 'loading' } | { status: 'ready'; rack: Rack } | { status: 'failed' };

/**
 * 3D view of the cellar room: floor, walls and all racks to scale. In the overview the room is turned and zoomed from
 * above; racks can be selected and, in the arrange mode, dragged. In the walk view the camera stands at eye level and
 * walks through the room; near racks show their bottles in detail, rows slide out and bottles can be zoomed onto.
 */
@Component({
  selector: 'app-cellar-room-3d',
  imports: [Icon, BottleSheet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    tabindex: '0',
    role: 'group',
    '[attr.aria-label]': "view() === 'walk' ? 'Kellerraum begehen' : 'Kellerraum in 3D'",
    '(keydown)': 'onKeyDown($event)',
    '(keyup)': 'onKeyUp($event)',
    '(blur)': 'keys.clear()',
    '(document:keydown)': 'onDocumentKey($event)',
  },
  template: `
    <canvas #canvas aria-hidden="true"></canvas>
    <div class="top-left">
      @if (!canArrange()) {
        <div class="segmented" role="group" aria-label="Ansicht des Raums">
          <button type="button" class="chip" [attr.aria-pressed]="view() === 'overview'" (click)="setView('overview')">
            <app-icon name="cube" /> Übersicht
          </button>
          <button type="button" class="chip" [attr.aria-pressed]="view() === 'walk'" (click)="setView('walk')">
            <app-icon name="walk" /> Begehen
          </button>
        </div>
      }
      @if (selectedRow() && !focused()) {
        <button type="button" class="btn btn-small" (click)="retractRow()">
          <app-icon name="close" /> Reihe einfahren
        </button>
      }
    </div>
    <button type="button" class="btn btn-small reset" aria-label="Ansicht zurücksetzen" (click)="resetView()">
      <app-icon name="reset" /><span class="reset-label">Ansicht zurücksetzen</span>
    </button>

    @if (focused(); as f) {
      <app-bottle-sheet #sheet [slot]="f.slot" [wine]="focusedDetails()" [rackWidth]="rowWidthOf(f.rack, f.slot.row)" [columnWord]="isBarrelRack(f.rack) ? 'Position' : 'Spalte'" [rackName]="f.rack.name"
        [position]="focusedPosition()" [hasPrev]="hasNeighbor('prev')" [hasNext]="hasNeighbor('next')" [readonly]="readonly()"
        [wineLink]="wineLinkFor(f.slot)" (step)="stepFocus($event)" (slotActions)="slotActions.emit({ rack: f.rack, slot: $event })"
        (closed)="clearFocus()" (wineRequested)="wineRequested.emit($event)" />
    } @else if (view() === 'walk' && coarse) {
      <div class="joystick" aria-hidden="true" (pointerdown)="onJoystickDown($event)" (pointermove)="onJoystickMove($event)"
        (pointerup)="onJoystickUp($event)" (pointercancel)="onJoystickUp($event)" (lostpointercapture)="onJoystickUp($event)">
        <span class="knob" [style.transform]="knobTransform()"></span>
      </div>
    }

    @if (!focused()) {
      <p class="help muted" aria-hidden="true">{{ helpText() }}</p>
    }
    <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      height: var(--view3d-height);
      border: 1px solid var(--line);
      border-radius: var(--radius-m);
      background: radial-gradient(ellipse at 50% 40%, var(--surface), var(--surface-2));
      overflow: hidden;
      touch-action: none;
    }
    :host(:focus-visible) {
      outline: 2px solid var(--accent, currentColor);
      outline-offset: 2px;
    }
    canvas {
      display: block;
      width: 100%;
      height: 100%;
      cursor: pointer;
    }
    .top-left {
      position: absolute;
      top: var(--space-2);
      left: var(--space-2);
      z-index: 3;
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      align-items: center;
      max-width: calc(100% - 13rem);
    }
    @media (max-width: 600px) {
      .top-left {
        max-width: calc(100% - 4rem);
      }
      .reset-label {
        display: none;
      }
    }
    .top-left .segmented {
      background: color-mix(in srgb, var(--surface) 85%, transparent);
      border-radius: var(--radius-m);
      flex-wrap: nowrap;
      white-space: nowrap;
    }
    .reset {
      position: absolute;
      top: var(--space-2);
      right: var(--space-2);
      z-index: 3;
    }
    .help {
      position: absolute;
      left: var(--space-3);
      right: var(--space-3);
      bottom: var(--space-2);
      margin: 0;
      font-size: 0.8125rem;
      pointer-events: none;
      text-align: right;
    }
    .joystick {
      position: absolute;
      left: var(--space-3);
      bottom: calc(var(--space-3) + 1.5rem);
      z-index: 3;
      width: 7rem;
      height: 7rem;
      border: 1px solid var(--line);
      border-radius: 50%;
      background: color-mix(in srgb, var(--surface) 55%, transparent);
      touch-action: none;
    }
    .knob {
      position: absolute;
      left: calc(50% - 1.5rem);
      top: calc(50% - 1.5rem);
      width: 3rem;
      height: 3rem;
      border-radius: 50%;
      background: color-mix(in srgb, var(--ink) 35%, var(--surface));
      pointer-events: none;
    }
  `,
})
export class CellarRoom3d {
  readonly room = input.required<CellarRoom>();
  readonly selectedId = input<string | null>(null);
  readonly arrange = input(false);
  /** Looking at somebody else's room: no dragging and no slot actions, whatever `arrange` says. */
  readonly readonly = input(false);
  /** Overview or walking; the page may switch it, and the view switches it itself (switcher, tapping a rack). */
  readonly view = model<RoomView>('overview');
  /** Loads the full rack (slots with wines) for the detailed bottles. */
  readonly rackLoader = input<((id: string) => Promise<Rack>) | null>(null);
  /** Loads the longer details of a wine for the description sheet. */
  readonly detailsLoader = input<((wineId: string) => Promise<SheetDetails>) | null>(null);
  /** Router link of "Zum Wein"; null makes the button emit `wineRequested`. */
  readonly wineLink = input<((wineId: string) => unknown[]) | null>(null);
  /** A dialog of the page is open: keys belong to it. */
  readonly dialogOpen = input(false);
  private readonly canArrange = computed(() => allowsArrange(this.arrange(), this.readonly()));
  /** A rack was tapped (id) or the empty floor (null). */
  readonly rackTapped = output<string | null>();
  /** A rack was dropped on a valid spot. */
  readonly rackMoved = output<{ id: string; placement: RackPlacement }>();
  /** The door was dropped on a wall (always a valid spot). */
  readonly doorMoved = output<RoomDoor>();
  readonly dragChange = output<DragInfo | null>();
  /** WebGL is unavailable or was lost: the page switches to the list. */
  readonly contextLost = output<void>();
  /** "Fach-Aktionen" of the description sheet. */
  readonly slotActions = output<RoomSlotAction>();
  /** "Zum Wein" without a router link (friend's cellar). */
  readonly wineRequested = output<string>();
  /** Escape with nothing of the view's own to close (no zoom, no pulled-out row). */
  readonly escaped = output<void>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly sheet = viewChild<BottleSheet>('sheet');
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly glassTint = inject(GlassTintService);
  private readonly images = inject(ImageCache);
  private readonly ready = signal(false);
  protected readonly coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

  // ----- Rows and the zoomed bottle -----

  /** The row whose bottles are pulled out (one in the whole room). */
  protected readonly selectedRow = signal<{ rackId: string; row: number } | null>(null);
  private readonly focusedRef = signal<{ rackId: string; slotId: string } | null>(null);
  /** Full rack data of the racks shown in detail. */
  private readonly racks = signal<ReadonlyMap<string, RackEntry>>(new Map());
  protected readonly focused = computed(() => {
    const ref = this.focusedRef();
    if (!ref) return null;
    const entry = this.racks().get(ref.rackId);
    if (entry?.status !== 'ready') return null;
    const slot = entry.rack.slots.find((s) => s.id === ref.slotId);
    return slot ? { rack: entry.rack, slot } : null;
  });
  protected readonly focusedDetails = signal<SheetDetails | null>(null);
  protected readonly focusedPosition = computed(() => {
    const f = this.focused();
    return f ? rowPosition(f.rack.slots, f.slot) : null;
  });
  protected readonly announcement = signal('');
  private detailsRequest = 0;
  protected readonly knob = signal({ x: 0, y: 0 });
  protected readonly knobTransform = computed(() => `translate(${this.knob().x}px, ${this.knob().y}px)`);
  protected readonly helpText = computed(() => {
    if (this.canArrange()) return 'Regal ziehen zum Verschieben, sonst Ziehen zum Drehen und Mausrad zum Zoomen.';
    if (this.view() === 'walk') {
      return this.coarse
        ? 'Joystick zum Gehen, Wischen zum Umsehen, Tippen auf den Boden geht dorthin, Tippen auf ein Regal fährt eine Reihe aus.'
        : 'W/S oder Pfeil hoch/runter zum Gehen, A/D seitwärts, Pfeil links/rechts zum Drehen, Ziehen zum Umsehen, Klick auf den Boden geht dorthin, Klick auf ein Regal fährt eine Reihe aus.';
    }
    return 'Ziehen zum Drehen, Mausrad oder Zwei-Finger-Geste zum Zoomen, Tippen wählt ein Regal, Klick auf den Boden springt in den Raum.';
  });

  private renderer!: WebGLRenderer;
  private scene!: Scene;
  private camera!: PerspectiveCamera;
  private controls!: OrbitControls;
  private observer?: ResizeObserver;
  private environment?: Texture;
  private frame = 0;
  private loopFrame = 0;
  private lastTick = 0;
  private disposed = false;
  private cameraPlaced = false;
  private instant = false;
  private readonly reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  private readonly boxGeometry = new BoxGeometry(1, 1, 1);
  private readonly bottleGeometry = new CylinderGeometry(BOTTLE_RADIUS, BOTTLE_RADIUS, BOTTLE_LENGTH, 14).rotateX(Math.PI / 2);
  private readonly wood = new MeshStandardMaterial({ color: '#8b5e34', roughness: 0.8 });
  private readonly backWood = new MeshStandardMaterial({ color: '#7a5230', roughness: 0.9 });
  private readonly frameMaterials = new FrameMaterials();
  protected readonly rowWidthOf = rowWidth;
  protected readonly isBarrelRack = isBarrel;
  private readonly glass = new MeshStandardMaterial({ roughness: 0.25, metalness: 0, envMapIntensity: 1.2 });
  private readonly podiumMaterial = new MeshStandardMaterial({ color: '#8f8c86', roughness: 0.9 });
  private readonly hitMaterial = new MeshBasicMaterial({ visible: false });
  private readonly outlineMaterial = new LineBasicMaterial({ color: COLOR_SELECTED });
  private readonly decalMaterial = new MeshBasicMaterial({ color: COLOR_SELECTED, transparent: true, opacity: 0.45, depthWrite: false });
  private readonly decalGeometry = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  private outline: LineSegments | null = null;
  private decal: Mesh | null = null;
  private readonly kit = new RackKit(this.images, () => this.requestRender());
  /** Detailed racks (rack id → model) standing in for the simple ones. */
  private readonly models = new Map<string, RackModel>();

  private walls: Walls | null = null;
  private readonly nodes = new Map<string, RackNode>();
  private roomSize = { widthCm: 400, depthCm: 300, heightCm: 250 };

  private readonly raycaster = new Raycaster();
  private readonly floorPlane = new Plane(new Vector3(0, 1, 0), 0);
  private pointerStart: { x: number; y: number } | null = null;
  private drag: { id: string; offsetX: number; offsetZ: number; moved: boolean; last: DragInfo | null } | null = null;
  private doorDrag: { moved: boolean; last: RoomDoor | null } | null = null;
  /** The door while it is being dragged (shown instead of the stored one). */
  private previewDoor: RoomDoor | null = null;
  private startDistance = 8;

  // ----- Walking -----

  private walk: WalkPose = { x: 200, z: 150, yaw: 0 };
  /** Camera height while walking; lowered or raised to look at a pulled-out row straight on. */
  private eyeCm = EYE_HEIGHT_CM;
  /** Walking pose before a row was pulled out (back there when the row goes in again). */
  private beforeRow: { pose: WalkPose; pitch: number } | null = null;
  /** Where the camera went for the pulled-out row. */
  private rowPose: WalkPose | null = null;
  private pitch = 0;
  /** Where the walk was left (back there when walking again). */
  private lastWalk: WalkPose | null = null;
  /** Pitch for the next entry into the walk view (set when entering in front of a rack). */
  private nextPitch: number | null = null;
  protected readonly keys = new Set<string>();
  private joystick: { id: number; x: number; y: number } | null = null;
  private speed = 0;
  private lastDirection = { forward: 0, strafe: 0 };
  /** Walking on its own to a tapped spot of the floor. */
  private autoWalk: { target: WalkPoint; yaw: number } | null = null;
  /** Pointer used to look around (dragging) in the walk view. */
  private look: { id: number; startX: number; startY: number; lastX: number; lastY: number; time: number; moved: boolean } | null = null;
  private cameraMove: { from: CameraState; to: CameraState; start: number; last?: number; duration: number; done?: () => void } | null = null;
  private inset = 0;
  /** Camera before zooming onto a bottle (back there with "Zurück zur Reihe"). */
  private savedCamera: CameraState | null = null;
  private detailIds = new Set<string>();

  constructor() {
    afterNextRender(() => this.init());

    effect(() => {
      const room = this.room();
      const selected = this.selectedId();
      const tint = this.glassTint.tint();
      this.canArrange();
      if (!this.ready()) return;
      untracked(() => this.sync(room, selected, tint));
    });

    // New room data (after saving or drinking): the full racks are loaded again.
    effect(() => {
      this.room();
      untracked(() => this.refreshRacks());
    });

    // The pulled-out row and the loaded racks drive the detailed models.
    effect(() => {
      const row = this.selectedRow();
      const racks = this.racks();
      const tint = this.glassTint.tint();
      if (!this.ready()) return;
      untracked(() => this.syncModels(racks, row, tint));
    });

    // Arranging happens in the overview.
    effect(() => {
      if (this.canArrange() && untracked(() => this.view()) === 'walk') untracked(() => this.setView('overview'));
    });

    // Switching the view moves the camera.
    let lastView: RoomView | null = null;
    effect(() => {
      const view = this.view();
      if (!this.ready()) return;
      untracked(() => {
        if (view !== lastView) this.enterView(view, lastView === null);
        lastView = view;
      });
    });

    // Fly to a newly selected rack: from the overview into the walk in front of it; when walking, only to far racks.
    let lastFocus: string | null = null;
    effect(() => {
      const id = this.selectedId();
      const arrange = this.canArrange();
      if (!this.ready()) return;
      untracked(() => {
        if (id !== null && id !== lastFocus && !arrange) this.focusRack(id);
        lastFocus = id;
      });
    });

    // A zoomed bottle whose slot is gone (drunk, taken out) ends the zoom.
    effect(() => {
      const ref = this.focusedRef();
      const entry = ref ? this.racks().get(ref.rackId) : undefined;
      if (ref && entry?.status === 'ready' && !entry.rack.slots.some((s) => s.id === ref.slotId)) {
        untracked(() => this.clearFocus());
      }
    });

    inject(DestroyRef).onDestroy(() => this.dispose());
  }

  /** Back to the overview that shows the whole room. */
  resetView(): void {
    if (!this.camera) return;
    if (this.view() !== 'overview') {
      this.setView('overview');
      return;
    }
    this.flyToOverview();
  }

  protected setView(view: RoomView): void {
    if (view === 'walk' && this.canArrange()) return;
    this.view.set(view);
  }

  /** Moves the camera in front of a rack: in the walk view at eye level (from the overview this starts walking). */
  focusRack(id: string): void {
    if (!this.camera) return;
    if (this.view() === 'walk' && rackAhead(this.room(), id, this.walk)) return;
    const pose = standInFront(this.room(), id);
    if (!pose) return;
    if (this.view() !== 'walk') {
      this.lastWalk = pose;
      this.nextPitch = pitchToRack(this.room(), id, pose);
      this.view.set('walk');
      return;
    }
    this.walkTo(pose, pitchToRack(this.room(), id, pose));
  }

  private init(): void {
    const canvas = this.canvas().nativeElement;
    try {
      this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      this.contextLost.emit();
      return;
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new Scene();
    const pmrem = new PMREMGenerator(this.renderer);
    const env = new RoomEnvironment();
    this.environment = pmrem.fromScene(env, 0.04).texture;
    this.scene.environment = this.environment;
    this.scene.environmentIntensity = 0.5;
    env.dispose();
    pmrem.dispose();
    this.scene.add(new HemisphereLight(0xfff4e0, 0x3a2a20, 0.4));
    const sun = new DirectionalLight(0xffffff, 0.9);
    sun.position.set(3, 6, 5);
    this.scene.add(sun);

    this.camera = new PerspectiveCamera(40, 1, 0.05, 200);
    this.camera.rotation.order = 'YXZ';
    // Registered before OrbitControls so that a rack drag can switch the camera controls off first.
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerCancel);
    canvas.addEventListener('webglcontextlost', this.onContextLost);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enablePan = false;
    this.controls.enableDamping = false;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.addEventListener('change', () => {
      this.updateWalls();
      this.requestRender();
    });

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(this.host.nativeElement);
    this.resize();
    this.ready.set(true);
  }

  private readonly onContextLost = (event: Event) => {
    event.preventDefault();
    this.contextLost.emit();
  };

  // ----- Scene building -----

  private sync(room: CellarRoom, selectedId: string | null, tint: GlassTint = this.glassTint.tint()): void {
    const sizeChanged =
      room.widthCm !== this.roomSize.widthCm || room.depthCm !== this.roomSize.depthCm || room.heightCm !== this.roomSize.heightCm;
    this.roomSize = { widthCm: room.widthCm, depthCm: room.depthCm, heightCm: room.heightCm };
    if (!this.walls || this.walls.key !== this.wallKey(room, room.door ?? null)) this.buildWalls(room);

    const alive = new Set<string>();
    for (const rack of room.racks) {
      if (!rack.placement) continue;
      alive.add(rack.id);
      const key = `${tint}|${rack.type ?? 'Closed'}:${rack.barrelSize ?? ''}|${rack.height}x${rack.width}x${rack.placement.elevationCm ?? 0}|${rack.slots.map((s) => `${s.row},${s.column},${s.type}`).join(';')}`;
      let node = this.nodes.get(rack.id);
      if (node?.key !== key) {
        if (node) this.removeNode(rack.id);
        node = this.buildNode(rack, key, tint);
        this.nodes.set(rack.id, node);
        this.scene.add(node.group);
      }
      this.positionNode(node, footprint(rack, rack.placement), rack.placement.rotation, rack.placement.elevationCm ?? 0);
    }
    for (const id of [...this.nodes.keys()]) if (!alive.has(id)) this.removeNode(id);
    for (const [id, rackModel] of this.models) this.placeModel(id, rackModel);

    this.showOutline(this.view() === 'walk' ? null : selectedId, COLOR_SELECTED);
    if (sizeChanged || !this.cameraPlaced) this.fitCamera(true);
    if (this.view() === 'walk') this.keepWalkInside();
    this.updateWalls();
    this.requestRender();
  }

  private wallKey(room: CellarRoom, door: RoomDoor | null): string {
    return `${room.widthCm}x${room.depthCm}x${room.heightCm}|${door ? `${door.wall}:${door.offsetCm}` : '-'}`;
  }

  private buildWalls(room: CellarRoom): void {
    this.clearWalls();
    const door = this.previewDoor ?? room.door ?? null;
    const w = room.widthCm * CM;
    const d = room.depthCm * CM;
    const h = room.heightCm * CM;
    const disposables: (BufferGeometry | Material)[] = [];
    const objects: Object3D[] = [];
    const meshes: { mesh: Mesh; outward: Vector3 }[] = [];
    let doorLeaf: Mesh | null = null;

    const floorGeometry = new PlaneGeometry(w, d).rotateX(-Math.PI / 2);
    const floor = new Mesh(floorGeometry, new MeshStandardMaterial({ color: '#a39679', roughness: 0.95 }));
    floor.position.set(w / 2, 0, d / 2);
    objects.push(floor);
    disposables.push(floorGeometry, floor.material as Material);

    // Grid every 50 cm helps judging distances.
    const points: number[] = [];
    for (let x = 0.5; x < w; x += 0.5) points.push(x, 0.002, 0, x, 0.002, d);
    for (let z = 0.5; z < d; z += 0.5) points.push(0, 0.002, z, w, 0.002, z);
    const gridGeometry = new BufferGeometry();
    gridGeometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    const gridMaterial = new LineBasicMaterial({ color: '#7f735c', transparent: true, opacity: 0.5 });
    objects.push(new LineSegments(gridGeometry, gridMaterial));
    disposables.push(gridGeometry, gridMaterial);

    // Walls in the order of the door wall index: 0 back, 1 right, 2 front, 3 left.
    // `lo`/`hi` span the wall along its axis (x for back/front, z for left/right).
    const wallSpecs = [
      { axis: 'x', fixed: -WALL / 2, lo: -WALL, hi: w + WALL, outward: new Vector3(0, 0, -1) },
      { axis: 'z', fixed: w + WALL / 2, lo: 0, hi: d, outward: new Vector3(1, 0, 0) },
      { axis: 'x', fixed: d + WALL / 2, lo: -WALL, hi: w + WALL, outward: new Vector3(0, 0, 1) },
      { axis: 'z', fixed: -WALL / 2, lo: 0, hi: d, outward: new Vector3(-1, 0, 0) },
    ];
    const material = (color: string, roughness: number) => {
      const m = new MeshStandardMaterial({ color, roughness, transparent: true });
      disposables.push(m);
      return m;
    };
    wallSpecs.forEach((spec, wall) => {
      const wallMaterial = material('#ddd5c6', 0.9);
      // A box piece of the wall: along its axis from `from` to `to`, in height from `y0` to `y1`.
      const piece = (from: number, to: number, y0: number, y1: number, m: Material, thickness = WALL): Mesh | null => {
        if (to - from <= 0.001 || y1 - y0 <= 0.001) return null;
        const mesh = new Mesh(this.boxGeometry, m);
        const along = (from + to) / 2;
        if (spec.axis === 'x') {
          mesh.scale.set(to - from, y1 - y0, thickness);
          mesh.position.set(along, (y0 + y1) / 2, spec.fixed);
        } else {
          mesh.scale.set(thickness, y1 - y0, to - from);
          mesh.position.set(spec.fixed, (y0 + y1) / 2, along);
        }
        objects.push(mesh);
        meshes.push({ mesh, outward: spec.outward });
        return mesh;
      };
      if (door?.wall !== wall) {
        piece(spec.lo, spec.hi, 0, h, wallMaterial);
        return;
      }
      const a = door.offsetCm * CM;
      const b = a + DOOR_WIDTH_CM * CM;
      const top = doorHeight(room.heightCm) * CM;
      const jamb = 0.05;
      const frameMaterial = material('#c9b79a', 0.7);
      const leafMaterial = material('#3f6f8f', 0.6);
      const handleMaterial = material('#d9c27a', 0.4);
      piece(spec.lo, a, 0, h, wallMaterial);
      piece(b, spec.hi, 0, h, wallMaterial);
      piece(a, b, top, h, wallMaterial);
      piece(a, a + jamb, 0, top, frameMaterial);
      piece(b - jamb, b, 0, top, frameMaterial);
      piece(a + jamb, b - jamb, top - jamb, top, frameMaterial);
      doorLeaf = piece(a + jamb, b - jamb, 0, top - jamb, leafMaterial, 0.035);
      piece(b - jamb - 0.12, b - jamb - 0.09, Math.min(1, top - 0.2), Math.min(1.08, top - 0.12), handleMaterial, WALL + 0.03);
    });
    for (const object of objects) this.scene.add(object);
    this.walls = { meshes, objects, disposables, key: this.wallKey(room, door), doorLeaf };
  }

  private clearWalls(): void {
    if (!this.walls) return;
    for (const object of this.walls.objects) this.scene.remove(object);
    for (const item of this.walls.disposables) item.dispose();
    this.walls = null;
  }

  private buildNode(rack: RoomRack, key: string, tint: GlassTint): RackNode {
    const group = new Group();
    const w = rackWidthCm(rack) * CM;
    const h = rackHeightCm(rack) * CM;
    const d = rackDepthCm(rack) * CM;
    const instanced: InstancedMesh[] = [];
    const matrix = new Matrix4();
    const scale = new Vector3();
    const position = new Vector3();

    // The frame of the rack type, built in rack units (one cell) and centred: scaled to metres, lifted onto the floor.
    const middle = (frameHeight(rack) * CELL) / 2;
    const frame = buildRackFrame(rack, this.frameMaterials);
    const frameGroup = new Group();
    frameGroup.scale.setScalar(CELL);
    frameGroup.position.y = middle;
    for (const object of frame.objects) {
      frameGroup.add(object);
      if (object instanceof InstancedMesh) instanced.push(object);
    }
    group.add(frameGroup);

    if (rack.slots.length > 0) {
      // Front-flush and never longer than the rack is deep, so no base shows behind it.
      const length = Math.min(BOTTLE_LENGTH, d - 0.015 - 0.02);
      const bottles = new InstancedMesh(this.bottleGeometry, this.glass, rack.slots.length);
      const color = new Color();
      rack.slots.forEach((slot, i) => {
        const center = slotCenter(rack, slot.row, slot.column);
        const x = center.x * CELL;
        const y = middle + center.y * CELL;
        matrix.compose(position.set(x, y, d / 2 - length / 2 - 0.015), IDENTITY, scale.set(1, 1, length / BOTTLE_LENGTH));
        bottles.setMatrixAt(i, matrix);
        bottles.setColorAt(i, color.set(glassColor(slot.type, tint)));
      });
      instanced.push(bottles);
      group.add(bottles);
    }

    // A rack above the floor stands on a podium of exactly its floor area; the group origin is the rack's underside.
    const lift = (rack.placement?.elevationCm ?? 0) * CM;
    if (lift > 0) {
      const podium = new Mesh(this.boxGeometry, this.podiumMaterial);
      podium.scale.set(w + BOARD, lift, d);
      podium.position.set(0, -lift / 2, 0);
      group.add(podium);
    }

    const hit = new Mesh(this.boxGeometry, this.hitMaterial);
    hit.scale.set(w + BOARD, h + BOARD + lift, d);
    hit.position.set(0, (h + BOARD - lift) / 2, 0);
    hit.userData['rackId'] = rack.id;
    group.add(hit);

    return { key, group, hit, instanced, disposables: frame.disposables };
  }

  private removeNode(id: string): void {
    const node = this.nodes.get(id);
    if (!node) return;
    this.scene.remove(node.group);
    for (const mesh of node.instanced) mesh.dispose();
    for (const item of node.disposables) item.dispose();
    this.nodes.delete(id);
  }

  /** Places the rack group over the given floor area (cm), rotated like the placement. */
  private positionNode(node: RackNode, rect: Rect, rotation: number, elevationCm: number): void {
    node.group.position.set((rect.x + rect.w / 2) * CM, elevationCm * CM, (rect.z + rect.d / 2) * CM);
    node.group.rotation.y = -rotation * (Math.PI / 2);
  }

  private showOutline(id: string | null, color: string, rect?: Rect): void {
    if (this.outline) {
      this.scene.remove(this.outline);
      this.outline.geometry.dispose();
      this.outline = null;
    }
    if (this.decal) {
      this.scene.remove(this.decal);
      this.decal = null;
    }
    if (id === null) return;
    const rack = this.room().racks.find((r) => r.id === id);
    if (!rack?.placement) return;
    const box = rect ?? footprint(rack, rack.placement);
    const height = frameHeight(rack) * CELL;
    const edges = new EdgesGeometry(new BoxGeometry(box.w * CM + 0.04, height + 0.04, box.d * CM + 0.04));
    this.outlineMaterial.color.set(color);
    this.outline = new LineSegments(edges, this.outlineMaterial);
    const lift = (rack.placement.elevationCm ?? 0) * CM;
    this.outline.position.set((box.x + box.w / 2) * CM, lift + height / 2 + 0.02, (box.z + box.d / 2) * CM);
    this.scene.add(this.outline);

    this.decalMaterial.color.set(color);
    this.decal = new Mesh(this.decalGeometry, this.decalMaterial);
    this.decal.scale.set(box.w * CM, 1, box.d * CM);
    this.decal.position.set((box.x + box.w / 2) * CM, 0.004, (box.z + box.d / 2) * CM);
    this.scene.add(this.decal);
  }

  /** Walls between the camera and the middle of the room become see-through (overview only; walking, all are solid). */
  private updateWalls(): void {
    if (!this.walls || !this.camera) return;
    // While walking and during every camera flight a wall turns see-through only once the camera is outside it, so
    // flying out of the room back to the overview does not open a side wall on the way.
    const strict = this.view() === 'walk' || this.cameraMove !== null;
    const { widthCm, depthCm } = this.roomSize;
    const fromCenter = this.camera.position.clone().sub(new Vector3((widthCm * CM) / 2, 0, (depthCm * CM) / 2));
    for (const { mesh, outward } of this.walls.meshes) {
      const material = mesh.material as MeshStandardMaterial;
      // Overview at rest: walls on the camera side see-through. Otherwise only while the camera is outside the wall.
      const half = Math.abs(outward.x) > 0.5 ? (widthCm * CM) / 2 : (depthCm * CM) / 2;
      const facing = fromCenter.dot(outward) > (strict ? half : 0);
      material.opacity = facing ? 0.1 : 1;
      material.depthWrite = !facing;
    }
  }

  // ----- Detailed racks -----

  /** Loads the full racks again (the room changed); the shown models stay until the new data is there. */
  private refreshRacks(): void {
    const ids = [...this.racks().keys()];
    this.racks.set(new Map());
    for (const id of ids) void this.loadRack(id, true);
  }

  private async loadRack(id: string, keepModel = false): Promise<void> {
    const loader = this.rackLoader();
    if (!loader) return;
    if (!keepModel) this.racks.update((map) => new Map(map).set(id, { status: 'loading' }));
    try {
      const rack = await loader(id);
      if (this.disposed) return;
      this.racks.update((map) => new Map(map).set(id, { status: 'ready', rack }));
    } catch {
      if (this.disposed) return;
      // The rack keeps its simple bottles.
      this.racks.update((map) => new Map(map).set(id, { status: 'failed' }));
    }
  }

  /** Which racks to show in detail now: near ones while walking, and the one with the pulled-out row. */
  private updateDetailSet(): void {
    const keep = this.selectedRow()?.rackId ?? null;
    const ids =
      this.view() === 'walk' ? detailedRacks(this.room(), this.walk, this.detailIds, keep) : keep ? [keep] : [];
    const next = new Set(ids);
    if (next.size === this.detailIds.size && ids.every((id) => this.detailIds.has(id))) return;
    this.detailIds = next;
    for (const id of ids) if (!this.racks().has(id)) void this.loadRack(id);
    this.syncModels(this.racks(), this.selectedRow(), this.glassTint.tint());
  }

  private syncModels(racks: ReadonlyMap<string, RackEntry>, row: { rackId: string; row: number } | null, tint: GlassTint): void {
    if (!this.scene) return;
    for (const [id, rackModel] of [...this.models]) {
      const entry = racks.get(id);
      const keepOld = entry === undefined && this.detailIds.has(id); // reloading after a change
      if (!this.detailIds.has(id) || (!keepOld && entry?.status !== 'ready')) {
        this.scene.remove(rackModel);
        rackModel.dispose();
        this.models.delete(id);
        const node = this.nodes.get(id);
        if (node) for (const child of node.group.children) child.visible = true;
      }
    }
    for (const id of this.detailIds) {
      const entry = racks.get(id);
      if (entry?.status !== 'ready') continue;
      let rackModel = this.models.get(id);
      if (!rackModel) {
        rackModel = new RackModel(this.kit);
        this.models.set(id, rackModel);
        this.scene.add(rackModel);
      }
      rackModel.sync(entry.rack, row?.rackId === id ? row.row : null, tint, this.reducedMotion);
      this.placeModel(id, rackModel);
    }
    this.startLoop();
    this.requestRender();
  }

  /** Puts a detailed rack where its simple one stands (and hides the simple one). */
  private placeModel(id: string, rackModel: RackModel): void {
    const rack = this.room().racks.find((r) => r.id === id);
    const node = this.nodes.get(id);
    if (!rack?.placement || !node) {
      rackModel.visible = false;
      return;
    }
    const rect = footprint(rack, rack.placement);
    const lift = (rack.placement.elevationCm ?? 0) * CM;
    rackModel.visible = true;
    rackModel.scale.setScalar(CELL);
    rackModel.position.set((rect.x + rect.w / 2) * CM, lift + (frameHeight(rack) * CELL) / 2, (rect.z + rect.d / 2) * CM);
    rackModel.rotation.y = -rack.placement.rotation * (Math.PI / 2);
    rackModel.updateMatrixWorld(true);
    // The simple rack stays as tap target (its hit box), only its look is replaced.
    for (const child of node.group.children) child.visible = child === node.hit;
  }

  // ----- Rows and zoom -----

  private selectRow(rackId: string, row: number): void {
    this.clearFocus();
    this.selectedRow.set({ rackId, row });
    this.lookAtRow(rackId, row);
    const name = this.room().racks.find((r) => r.id === rackId)?.name ?? '';
    this.announcement.set(`Reihe ${row} von „${name}“ ausgefahren.`);
    this.updateDetailSet();
  }

  protected retractRow(): void {
    this.clearFocus();
    if (!this.selectedRow()) return;
    this.selectedRow.set(null);
    this.leaveRow();
    this.announcement.set('Reihe eingefahren.');
    this.updateDetailSet();
  }

  /**
   * Looks at a pulled-out row straight on: the camera goes to the height of the standing bottles (lower for low rows,
   * higher for racks on a podium) and steps back far enough to show the whole row.
   */
  private lookAtRow(rackId: string, row: number): void {
    if (!this.camera) return;
    const view = rowViewPose(this.room(), rackId, row, WALK_FOV, this.camera.aspect);
    if (!view) return;
    if (!this.beforeRow) this.beforeRow = { pose: { ...this.walk }, pitch: this.pitch };
    this.eyeCm = view.eyeCm;
    this.rowPose = { ...view.pose };
    if (this.view() !== 'walk') {
      this.lastWalk = view.pose;
      this.nextPitch = 0;
      this.view.set('walk');
      return;
    }
    this.walkTo(view.pose, 0);
  }

  /** Back to eye height (and to where one stood) when the row goes in again. */
  private leaveRow(): void {
    const before = this.beforeRow;
    const rowPose = this.rowPose;
    this.beforeRow = null;
    this.rowPose = null;
    if (this.eyeCm === EYE_HEIGHT_CM && !before) return;
    this.eyeCm = EYE_HEIGHT_CM;
    if (this.view() !== 'walk') return;
    // Still where the row view put us: back to where one stood; walked on since: stand up where one is now.
    const stayed = rowPose && Math.hypot(rowPose.x - this.walk.x, rowPose.z - this.walk.z) < 1;
    if (before && stayed) this.walkTo(before.pose, before.pitch);
    else this.walkTo(this.walk, WALK_PITCH);
  }

  private focusSlot(rackId: string, slot: RackSlot): void {
    const rackModel = this.models.get(rackId);
    if (!rackModel) return;
    const opening = this.focusedRef() === null;
    if (opening) this.savedCamera = this.cameraState();
    this.selectedRow.set({ rackId, row: slot.row });
    this.focusedRef.set({ rackId, slotId: slot.id });
    this.keys.clear();
    this.autoWalk = null;
    void this.loadDetails(slot.wine.id);

    const { x, y, zShift, floorY } = rackModel.pulledCenter(slot.row, slot.column);
    const scale = rackBottleScale(slot.wine.bottleSizeMl);
    const t = focusTarget(x, y, scale, floorY);
    t.z += zShift;
    const target = rackModel.localToWorld(new Vector3(t.x, t.y, t.z));
    const direction = new Vector3(0, 0, 1).applyQuaternion(rackModel.quaternion);
    const distance = focusDistance(this.camera.fov, scale, FOCUS_INSET) * CELL;
    const position = target.clone().addScaledVector(direction, distance);
    this.moveCamera({ position, quaternion: lookRotation(position, target), inset: FOCUS_INSET }, opening ? FOCUS_DURATION_MS : NEIGHBOR_DURATION_MS);
    if (opening) setTimeout(() => this.sheet()?.focusTitle());
  }

  protected clearFocus(): void {
    if (!this.focusedRef()) return;
    this.focusedRef.set(null);
    this.focusedDetails.set(null);
    this.detailsRequest++;
    const back = this.savedCamera;
    this.savedCamera = null;
    if (back) this.moveCamera({ ...back, inset: 0 }, FOCUS_DURATION_MS);
    this.host.nativeElement.focus({ preventScroll: true });
  }

  protected stepFocus(direction: 'prev' | 'next'): void {
    const f = this.focused();
    if (!f) return;
    const target = neighborSlot(f.rack.slots, f.slot, direction);
    if (target) this.focusSlot(f.rack.id, target);
  }

  protected hasNeighbor(direction: 'prev' | 'next'): boolean {
    const f = this.focused();
    return !!f && neighborSlot(f.rack.slots, f.slot, direction) !== null;
  }

  protected wineLinkFor(slot: RackSlot): unknown[] | null {
    return this.wineLink()?.(slot.wine.id) ?? null;
  }

  private async loadDetails(wineId: string): Promise<void> {
    const loader = this.detailsLoader();
    const request = ++this.detailsRequest;
    if (this.focusedDetails()?.wineId !== wineId) this.focusedDetails.set(null);
    if (!loader) return;
    try {
      const details = await loader(wineId);
      if (request === this.detailsRequest) this.focusedDetails.set(details);
    } catch {
      // The sheet keeps name, producer, vintage and type from the slot.
    }
  }

  // ----- Camera -----

  private fitCamera(move: boolean): void {
    const { widthCm, depthCm, heightCm } = this.roomSize;
    const radius = 0.5 * Math.hypot(widthCm * CM, depthCm * CM, Math.min(heightCm * CM, 2.5));
    const halfFov = ((OVERVIEW_FOV / 2) * Math.PI) / 180;
    const byHeight = radius / Math.sin(halfFov);
    const byWidth = radius / Math.sin(Math.atan(Math.tan(halfFov) * Math.max(this.camera.aspect, 0.2)));
    this.startDistance = Math.max(byHeight, byWidth) * 0.95;
    this.controls.minDistance = 0.8;
    this.controls.maxDistance = this.startDistance * 2.5;
    if (move && this.view() === 'overview') {
      this.cameraPlaced = true;
      this.instant = true;
      this.flyToOverview();
      this.instant = false;
    }
  }

  private overviewPose(): { position: Vector3; target: Vector3 } {
    const { widthCm, depthCm, heightCm } = this.roomSize;
    const target = new Vector3((widthCm * CM) / 2, Math.min(heightCm * CM, 1.8) / 3, (depthCm * CM) / 2);
    const position = target.clone().add(new Vector3(0, this.startDistance * 0.62, this.startDistance * 0.78));
    return { position, target };
  }

  private flyToOverview(): void {
    const { position, target } = this.overviewPose();
    this.controls.enabled = false;
    this.moveCamera({ position, quaternion: lookRotation(position, target), inset: 0, fov: OVERVIEW_FOV }, FLY_MS, () => {
      this.controls.target.copy(target);
      this.controls.enabled = true;
      this.controls.update();
    });
  }

  /** Camera moves on switching the view: into the room at eye level, or up to the overview. */
  private enterView(view: RoomView, first: boolean): void {
    this.keys.clear();
    this.autoWalk = null;
    this.speed = 0;
    if (view === 'walk') {
      this.controls.enabled = false;
      this.showOutline(null, COLOR_SELECTED);
      const pose = this.lastWalk ?? startPose(this.room());
      this.walk = { ...pose };
      this.pitch = this.nextPitch ?? WALK_PITCH;
      this.nextPitch = null;
      this.moveCamera(this.walkCamera(), first ? 0 : WALK_FLY_MS);
      this.announcement.set('Begehen: Mit W/S oder Pfeil hoch/runter gehen, A/D seitwärts, Pfeil links/rechts drehen, durch Ziehen umsehen.');
      this.host.nativeElement.focus({ preventScroll: true });
    } else {
      if (!first) this.lastWalk = { ...this.walk };
      if (first) this.setFov(OVERVIEW_FOV);
      this.focusedRef.set(null);
      this.focusedDetails.set(null);
      this.savedCamera = null;
      this.selectedRow.set(null);
      this.eyeCm = EYE_HEIGHT_CM;
      this.beforeRow = null;
      this.rowPose = null;
      this.showOutline(this.selectedId(), COLOR_SELECTED);
      if (first) this.fitCamera(true);
      else this.flyToOverview();
      this.announcement.set(first ? '' : 'Übersicht über den ganzen Raum.');
    }
    this.updateDetailSet();
    this.updateWalls();
  }

  private setFov(fov: number): void {
    if (this.camera.fov === fov) return;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }

  /** Camera of the current walking pose. */
  private walkCamera(): CameraState {
    const position = new Vector3(this.walk.x * CM, this.eyeCm * CM, this.walk.z * CM);
    const quaternion = new Quaternion().setFromEuler(new Object3D().rotation.set(this.pitch, this.walk.yaw, 0, 'YXZ'));
    return { position, quaternion, inset: 0, fov: WALK_FOV };
  }

  /** Moves smoothly (or at once) to a walking pose, e.g. in front of a rack. */
  private walkTo(pose: WalkPose, pitch = WALK_PITCH): void {
    this.autoWalk = null;
    this.walk = { ...pose };
    this.pitch = pitch;
    this.moveCamera(this.walkCamera(), WALK_FLY_MS);
    this.updateDetailSet();
  }

  private cameraState(): CameraState {
    return { position: this.camera.position.clone(), quaternion: this.camera.quaternion.clone(), inset: this.inset, fov: this.camera.fov };
  }

  /** Moves the camera to a state, smoothly (or at once with reduced motion or a duration of 0). */
  private moveCamera(to: CameraState, duration: number, done?: () => void): void {
    if (this.reducedMotion || this.instant || duration <= 0) {
      this.cameraMove = null;
      this.applyCamera(to);
      done?.();
      return;
    }
    this.cameraMove = { from: this.cameraState(), to, start: performance.now(), duration, done };
    this.startLoop();
  }

  private applyCamera(state: CameraState): void {
    this.camera.position.copy(state.position);
    this.camera.quaternion.copy(state.quaternion);
    this.inset = state.inset;
    if (state.fov !== undefined) this.setFov(state.fov);
    this.updateViewOffset();
    this.updateWalls();
    this.requestRender();
  }

  /** Shifts the picture up so that its centre lies in the free part of the view above the description sheet. */
  private updateViewOffset(): void {
    const { clientWidth: w, clientHeight: h } = this.host.nativeElement;
    if (this.inset > 0.001 && w > 0 && h > 0) {
      this.camera.setViewOffset(w, h, 0, Math.round((h * this.inset) / 2), w, h);
    } else if (this.camera.view?.enabled) {
      this.camera.clearViewOffset();
    }
  }

  private stepCamera(now: number): void {
    const move = this.cameraMove;
    if (!move) return;
    // A slow frame (e.g. while racks are built) must not make the flight jump: count at most 1/30 s per frame.
    const gap = now - (move.last ?? move.start);
    if (gap > 34) move.start += gap - 34;
    move.last = now;
    const t = Math.min(1, (now - move.start) / move.duration);
    const e = t * t * (3 - 2 * t);
    this.applyCamera({
      position: move.from.position.clone().lerp(move.to.position, e),
      quaternion: move.from.quaternion.clone().slerp(move.to.quaternion, e),
      inset: move.from.inset + (move.to.inset - move.from.inset) * e,
      fov: move.to.fov === undefined ? undefined : move.from.fov! + (move.to.fov - move.from.fov!) * e,
    });
    if (t >= 1) {
      this.cameraMove = null;
      this.updateWalls();
      move.done?.();
    }
  }

  // ----- Walking -----

  /** Keeps the walking position free after the room changed (e.g. a rack was placed where the camera stands). */
  private keepWalkInside(): void {
    const room = this.room();
    const p = resolveWalk(this.walk, 0, 0, room, walkObstacles(room));
    if (p.x !== this.walk.x || p.z !== this.walk.z) {
      this.walk = { ...this.walk, ...p };
      if (!this.focusedRef() && !this.cameraMove) this.applyCamera(this.walkCamera());
    }
  }

  /** Input of keys and joystick as forward/strafe amounts (-1 … 1). */
  private walkInput(): { forward: number; strafe: number } {
    let forward = 0;
    let strafe = 0;
    for (const key of this.keys) {
      const [f, s] = WALK_KEYS[key] ?? [0, 0];
      forward += f;
      strafe += s;
    }
    if (this.joystick) {
      forward -= this.joystick.y;
      strafe += this.joystick.x;
    }
    const length = Math.hypot(forward, strafe);
    return length > 1 ? { forward: forward / length, strafe: strafe / length } : { forward, strafe };
  }

  private walking(): boolean {
    return this.view() === 'walk' && !this.focusedRef() && !this.cameraMove;
  }

  private stepWalk(dt: number): void {
    if (!this.walking()) return;
    const room = this.room();
    const input = this.walkInput();
    const amount = Math.min(1, Math.hypot(input.forward, input.strafe));
    let turned = false;
    let turnDirection = 0;
    for (const key of this.keys) turnDirection += TURN_KEYS[key] ?? 0;
    if (turnDirection !== 0) {
      this.autoWalk = null;
      this.walk.yaw += Math.sign(turnDirection) * TURN_SPEED_RAD_PER_S * dt;
      turned = true;
    }
    if (amount > 0) {
      this.autoWalk = null;
      this.lastDirection = input;
    }
    let moved = false;
    if (this.autoWalk) {
      const { target, yaw } = this.autoWalk;
      // Turn toward the walking direction first, then walk.
      const turn = angleDelta(this.walk.yaw, yaw);
      this.walk.yaw += Math.sign(turn) * Math.min(Math.abs(turn), dt * 4);
      this.pitch += -this.pitch * Math.min(1, dt * 4);
      const distance = Math.hypot(target.x - this.walk.x, target.z - this.walk.z);
      this.speed = Math.min(1, this.speed + dt / WALK_RAMP_S);
      const step = Math.min(distance, WALK_SPEED_CM_PER_S * this.speed * dt);
      const next = resolveWalk(
        this.walk,
        ((target.x - this.walk.x) / Math.max(distance, 1e-6)) * step,
        ((target.z - this.walk.z) / Math.max(distance, 1e-6)) * step,
        room,
        walkObstacles(room),
      );
      const progress = Math.hypot(next.x - this.walk.x, next.z - this.walk.z);
      this.walk.x = next.x;
      this.walk.z = next.z;
      if (distance - step < 1 || (progress < 0.01 && Math.abs(turn) < 0.01)) {
        this.autoWalk = null;
        this.speed = 0;
      }
      moved = true;
    } else {
      // Ramp up toward the input, ramp down after letting go (in the last direction).
      const target = amount;
      this.speed += Math.sign(target - this.speed) * Math.min(Math.abs(target - this.speed), dt / WALK_RAMP_S);
      if (this.speed > 0.001) {
        const dir = this.lastDirection;
        const length = Math.max(1e-6, Math.hypot(dir.forward, dir.strafe));
        const delta = walkDelta(this.walk.yaw, dir.forward / length, dir.strafe / length, this.speed, dt);
        const next = resolveWalk(this.walk, delta.x, delta.z, room, walkObstacles(room));
        this.walk.x = next.x;
        this.walk.z = next.z;
        moved = true;
      } else {
        this.speed = 0;
      }
    }
    if (moved || turned) {
      this.applyCamera(this.walkCamera());
      this.updateDetailSet();
    }
  }

  private needsLoop(): boolean {
    if (this.cameraMove || this.autoWalk || this.speed > 0 || this.keys.size > 0 || this.joystick) return true;
    for (const rackModel of this.models.values()) if (rackModel.animating) return true;
    return false;
  }

  private startLoop(): void {
    if (this.disposed || this.loopFrame || !this.renderer) return;
    if (!this.needsLoop()) return;
    this.lastTick = performance.now();
    this.loopFrame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    this.loopFrame = 0;
    if (this.disposed) return;
    const dt = Math.min(0.1, Math.max(0, (now - this.lastTick) / 1000));
    this.lastTick = now;
    this.stepCamera(now);
    this.stepWalk(dt);
    for (const rackModel of this.models.values()) rackModel.step((dt * 1000) / PULL_DURATION_MS);
    this.requestRender();
    if (this.needsLoop()) this.loopFrame = requestAnimationFrame(this.tick);
  };

  // ----- Keys -----

  protected onKeyDown(event: KeyboardEvent): void {
    if (!this.walkKeyAllowed(event)) return;
    if (!(event.key in WALK_KEYS) && !(event.key in TURN_KEYS)) return;
    event.preventDefault();
    this.keys.add(event.key);
    this.startLoop();
  }

  protected onKeyUp(event: KeyboardEvent): void {
    if (this.keys.delete(event.key)) event.preventDefault();
    // Shift/case changes: drop both spellings of a letter.
    if (event.key.length === 1) {
      this.keys.delete(event.key.toLowerCase());
      this.keys.delete(event.key.toUpperCase());
    }
  }

  private walkKeyAllowed(event: KeyboardEvent): boolean {
    if (this.view() !== 'walk' || this.focusedRef() || this.dialogOpen()) return false;
    if (event.ctrlKey || event.metaKey || event.altKey) return false;
    const tag = (event.target as HTMLElement | null)?.tagName;
    return !(tag && /^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(tag));
  }

  /** Arrow keys and Escape while a bottle is zoomed; Escape also slides a row back in. */
  protected onDocumentKey(event: KeyboardEvent): void {
    if (this.dialogOpen()) return;
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (this.focusedRef()) {
      const action = focusKeyAction(event.key, tag, false);
      if (!action) return;
      event.preventDefault();
      if (action === 'close') this.clearFocus();
      else this.stepFocus(action);
      return;
    }
    if (event.key !== 'Escape' || (tag && /^(INPUT|SELECT|TEXTAREA)$/.test(tag))) return;
    if (this.selectedRow()) {
      event.preventDefault();
      this.retractRow();
      return;
    }
    this.escaped.emit();
  }

  // ----- Joystick -----

  protected onJoystickDown(event: PointerEvent): void {
    if (this.joystick) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.joystick = { id: event.pointerId, x: 0, y: 0 };
    this.onJoystickMove(event);
  }

  protected onJoystickMove(event: PointerEvent): void {
    if (!this.joystick || event.pointerId !== this.joystick.id) return;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy);
    if (length > JOYSTICK_RADIUS) {
      dx = (dx / length) * JOYSTICK_RADIUS;
      dy = (dy / length) * JOYSTICK_RADIUS;
    }
    this.joystick = { id: event.pointerId, x: dx / JOYSTICK_RADIUS, y: dy / JOYSTICK_RADIUS };
    this.knob.set({ x: dx, y: dy });
    this.startLoop();
  }

  protected onJoystickUp(event: PointerEvent): void {
    if (!this.joystick || event.pointerId !== this.joystick.id) return;
    this.joystick = null;
    this.knob.set({ x: 0, y: 0 });
  }

  // ----- Pointer handling -----

  private pointerRay(event: PointerEvent): void {
    const rect = this.canvas().nativeElement.getBoundingClientRect();
    const pointer = new Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(pointer, this.camera);
  }

  private rackAt(event: PointerEvent): string | null {
    this.pointerRay(event);
    const hits = this.raycaster.intersectObjects([...this.nodes.values()].map((n) => n.hit), false);
    return (hits[0]?.object.userData['rackId'] as string | undefined) ?? null;
  }

  private floorPoint(event: PointerEvent): { x: number; z: number } | null {
    this.pointerRay(event);
    const point = this.raycaster.ray.intersectPlane(this.floorPlane, new Vector3());
    return point ? { x: point.x / CM, z: point.z / CM } : null;
  }

  private readonly onPointerDown = (event: PointerEvent) => {
    if (this.view() === 'walk') {
      this.host.nativeElement.focus({ preventScroll: true });
      if (this.look) return; // a second finger: looking goes on with the first one
      this.look = { id: event.pointerId, startX: event.clientX, startY: event.clientY, lastX: event.clientX, lastY: event.clientY, time: performance.now(), moved: false };
      try {
        this.canvas().nativeElement.setPointerCapture(event.pointerId);
      } catch {
        // Looking around works without capture, only not beyond the canvas.
      }
      return;
    }
    this.pointerStart = { x: event.clientX, y: event.clientY };
    if (!this.canArrange()) return;
    if (this.doorUnderPointer(event)) {
      this.doorDrag = { moved: false, last: null };
      this.captureDrag(event);
      return;
    }
    const id = this.rackAt(event);
    const rack = id ? this.room().racks.find((r) => r.id === id) : undefined;
    const point = this.floorPoint(event);
    if (!rack?.placement || !point) return;
    const rect = footprint(rack, rack.placement);
    this.drag = { id: rack.id, offsetX: point.x - rect.x, offsetZ: point.z - rect.z, moved: false, last: null };
    this.captureDrag(event);
  };

  private captureDrag(event: PointerEvent): void {
    this.controls.enabled = false;
    try {
      this.canvas().nativeElement.setPointerCapture(event.pointerId);
    } catch {
      // Capture is a convenience (moves outside the canvas); dragging works without it.
    }
  }

  /** Whether the pointer is on the door leaf and no rack is in front of it. */
  private doorUnderPointer(event: PointerEvent): boolean {
    const leaf = this.walls?.doorLeaf;
    if (!leaf) return false;
    this.pointerRay(event);
    const doorHit = this.raycaster.intersectObject(leaf, false)[0];
    if (!doorHit) return false;
    const rackHit = this.raycaster.intersectObjects([...this.nodes.values()].map((n) => n.hit), false)[0];
    return !rackHit || doorHit.distance < rackHit.distance;
  }

  private moveDoor(event: PointerEvent): void {
    const doorDrag = this.doorDrag;
    const start = this.pointerStart;
    if (!doorDrag || !start) return;
    if (!doorDrag.moved && Math.hypot(event.clientX - start.x, event.clientY - start.y) <= TAP_TOLERANCE) return;
    const point = this.floorPoint(event);
    if (!point) return;
    doorDrag.moved = true;
    const door = projectToWall(this.room(), point);
    if (doorDrag.last?.wall === door.wall && doorDrag.last.offsetCm === door.offsetCm) return;
    doorDrag.last = door;
    this.previewDoor = door;
    this.buildWalls(this.room());
    this.updateWalls();
    this.requestRender();
  }

  private readonly onPointerMove = (event: PointerEvent) => {
    if (this.view() === 'walk') {
      this.lookAround(event);
      return;
    }
    if (this.doorDrag) {
      this.moveDoor(event);
      return;
    }
    const drag = this.drag;
    const start = this.pointerStart;
    if (!drag || !start) return;
    if (!drag.moved && Math.hypot(event.clientX - start.x, event.clientY - start.y) <= TAP_TOLERANCE) return;
    const point = this.floorPoint(event);
    const room = this.room();
    const rack = room.racks.find((r) => r.id === drag.id);
    if (!point || !rack?.placement) return;
    drag.moved = true;

    const base = footprint(rack, rack.placement);
    const others = room.racks.filter((r) => r.id !== rack.id && r.placement).map((r) => footprint(r, r.placement!));
    const snapped = snapPosition({ ...base, x: point.x - drag.offsetX, z: point.z - drag.offsetZ }, room, others);
    const placement: RackPlacement = {
      x: snapped.x,
      z: snapped.z,
      rotation: rack.placement.rotation,
      elevationCm: rack.placement.elevationCm,
    };
    const fit = checkFit(room, rack, placement, room.racks);
    const rect = footprint(rack, placement);
    const node = this.nodes.get(rack.id);
    if (node) this.positionNode(node, rect, placement.rotation, placement.elevationCm ?? 0);
    this.showOutline(rack.id, fit.ok ? COLOR_VALID : COLOR_INVALID, rect);
    drag.last = { id: rack.id, x: placement.x, z: placement.z, valid: fit.ok, reason: fit.ok ? null : fit.reason };
    this.dragChange.emit(drag.last);
    this.requestRender();
  };

  /** Dragging in the walk view turns the view (not while a bottle is zoomed: then a swipe changes the bottle). */
  private lookAround(event: PointerEvent): void {
    const look = this.look;
    if (!look || event.pointerId !== look.id) return;
    if (!look.moved && Math.hypot(event.clientX - look.startX, event.clientY - look.startY) <= TAP_TOLERANCE) return;
    if (!look.moved) {
      // The first move past the tolerance turns from where the press began.
      look.lastX = look.startX;
      look.lastY = look.startY;
    }
    look.moved = true;
    const dx = event.clientX - look.lastX;
    const dy = event.clientY - look.lastY;
    look.lastX = event.clientX;
    look.lastY = event.clientY;
    if (this.focusedRef() || this.cameraMove) return;
    this.autoWalk = null;
    this.walk.yaw -= dx * LOOK_SPEED;
    this.pitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, this.pitch - dy * LOOK_SPEED));
    this.applyCamera(this.walkCamera());
  }

  private readonly onPointerUp = (event: PointerEvent) => {
    if (this.view() === 'walk') {
      const look = this.look;
      if (!look || event.pointerId !== look.id) return;
      this.look = null;
      const dx = event.clientX - look.startX;
      const dy = event.clientY - look.startY;
      if (this.focusedRef() && Math.abs(dx) >= SWIPE_MIN && Math.abs(dx) > 1.5 * Math.abs(dy) && performance.now() - look.time <= SWIPE_MAX_MS) {
        this.stepFocus(dx < 0 ? 'next' : 'prev');
        return;
      }
      if (!look.moved) this.walkTap(event);
      return;
    }
    const start = this.pointerStart;
    this.pointerStart = null;
    const drag = this.drag;
    const doorDrag = this.doorDrag;
    this.drag = null;
    this.doorDrag = null;
    this.controls.enabled = true;
    if (doorDrag) {
      this.previewDoor = null;
      if (doorDrag.moved && doorDrag.last) {
        // The preview stays on screen until the page stores the door (or the view returns to the stored one).
        this.doorMoved.emit(doorDrag.last);
        return;
      }
    }
    if (drag?.moved && drag.last) {
      const rack = this.room().racks.find((r) => r.id === drag.id);
      this.dragChange.emit(null);
      if (rack?.placement && drag.last.valid) {
        this.rackMoved.emit({
          id: drag.id,
          placement: { x: drag.last.x, z: drag.last.z, rotation: rack.placement.rotation, elevationCm: rack.placement.elevationCm },
        });
      } else {
        this.sync(this.room(), this.selectedId()); // springs back to the last valid position
      }
      return;
    }
    if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > TAP_TOLERANCE) return;
    const rackId = this.rackAt(event);
    if (rackId || this.canArrange()) {
      this.rackTapped.emit(rackId);
      return;
    }
    this.jumpToFloor(event);
  };

  /** A tap on the free floor in the overview: stand there (nearest free spot) at eye level, looking the way the overview looked. */
  private jumpToFloor(event: PointerEvent): void {
    const room = this.room();
    const floor = this.floorPoint(event);
    if (!floor || floor.x < 0 || floor.x > room.widthCm || floor.z < 0 || floor.z > room.depthCm) {
      this.rackTapped.emit(null);
      return;
    }
    const spot = nearestFree(floor, room, walkObstacles(room));
    const dir = this.camera.getWorldDirection(new Vector3());
    this.lastWalk = { ...spot, yaw: yawFromDirection(dir.x, dir.z) };
    this.nextPitch = WALK_PITCH;
    this.rackTapped.emit(null);
    this.view.set('walk');
  }

  /** A tap in the walk view: a pulled-out bottle zooms, a near rack's row slides out, a far rack is walked to, the floor walked onto. */
  private walkTap(event: PointerEvent): void {
    this.pointerRay(event);
    const ray = this.raycaster.ray;

    // A pulled-out bottle (of the selected row).
    let bottle: { rackId: string; slot: RackSlot; distance: number } | null = null;
    for (const [rackId, rackModel] of this.models) {
      const hit = rackModel.hitBottle(ray);
      if (hit && (!bottle || hit.distance < bottle.distance)) bottle = { rackId, ...hit };
    }
    if (bottle) {
      this.focusSlot(bottle.rackId, bottle.slot);
      return;
    }
    if (this.focusedRef()) {
      this.clearFocus();
      return;
    }

    // A rack (its frame or slots).
    const rackHit = this.raycaster.intersectObjects([...this.nodes.values()].map((n) => n.hit), false)[0];
    const floor = ray.intersectPlane(this.floorPlane, new Vector3());
    const floorDistance = floor ? floor.distanceTo(ray.origin) : Infinity;
    if (rackHit && rackHit.distance <= floorDistance) {
      const rackId = rackHit.object.userData['rackId'] as string;
      if (rackDistance(this.room(), rackId, this.walk) > NEAR_CM) {
        this.rackTapped.emit(rackId);
        const pose = standInFront(this.room(), rackId);
        if (pose) this.walkTo(pose, pitchToRack(this.room(), rackId, pose));
        return;
      }
      const row = this.rowAt(rackId);
      const selected = this.selectedRow();
      const action = tapAction(row, selected?.rackId === rackId ? selected.row : null, false);
      if (action === 'select' && row !== null) this.selectRow(rackId, row);
      else if (selected) this.retractRow();
      return;
    }

    // Empty space: slides a pulled-out row back in, else walks to the tapped spot of the floor.
    if (this.selectedRow()) {
      this.retractRow();
      return;
    }
    if (!floor) return;
    const room = this.room();
    const target = lastFreePoint(this.walk, { x: floor.x / CM, z: floor.z / CM }, room, walkObstacles(room));
    if (Math.hypot(target.x - this.walk.x, target.z - this.walk.z) < 5) return;
    this.rackTapped.emit(null);
    if (this.reducedMotion) {
      this.walk = { ...target, yaw: yawToward(this.walk, target) };
      this.pitch = WALK_PITCH;
      this.applyCamera(this.walkCamera());
      this.updateDetailSet();
      return;
    }
    this.autoWalk = { target, yaw: yawToward(this.walk, target) };
    this.startLoop();
  }

  /** Row of the rack under the pointer ray (detailed rack: its slot boxes; simple rack: the height of the hit). */
  private rowAt(rackId: string): number | null {
    const rackModel = this.models.get(rackId);
    if (rackModel) return rackModel.hitRow(this.raycaster);
    const node = this.nodes.get(rackId);
    const rack = this.room().racks.find((r) => r.id === rackId);
    if (!node || !rack) return null;
    const hit = this.raycaster.intersectObject(node.hit, false)[0];
    if (!hit) return null;
    const local = node.group.worldToLocal(hit.point.clone());
    return rowAtHeight(rack, (local.y - (frameHeight(rack) * CELL) / 2) / CELL);
  }

  private readonly onPointerCancel = (event: PointerEvent) => {
    if (this.look?.id === event.pointerId) this.look = null;
    this.pointerStart = null;
    if (this.view() === 'walk') return;
    this.controls.enabled = true;
    if (this.doorDrag?.moved) {
      this.doorDrag = null;
      this.previewDoor = null;
      this.sync(this.room(), this.selectedId());
    }
    this.doorDrag = null;
    if (this.drag?.moved) {
      this.drag = null;
      this.dragChange.emit(null);
      this.sync(this.room(), this.selectedId());
    }
    this.drag = null;
  };

  // ----- Rendering -----

  private resize(): void {
    const { clientWidth, clientHeight } = this.host.nativeElement;
    if (clientWidth === 0 || clientHeight === 0) return;
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
    this.updateViewOffset();
    this.fitCamera(false);
    this.requestRender();
  }

  private requestRender(): void {
    if (this.frame || !this.renderer) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.renderer.render(this.scene, this.camera);
    });
  }

  private dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    cancelAnimationFrame(this.loopFrame);
    this.observer?.disconnect();
    if (!this.renderer) return;
    const canvas = this.canvas().nativeElement;
    for (const [type, handler] of [
      ['pointerdown', this.onPointerDown],
      ['pointermove', this.onPointerMove],
      ['pointerup', this.onPointerUp],
      ['pointercancel', this.onPointerCancel],
      ['webglcontextlost', this.onContextLost],
    ] as [string, EventListener][]) {
      canvas.removeEventListener(type, handler);
    }
    this.controls.dispose();
    for (const rackModel of this.models.values()) rackModel.dispose();
    this.models.clear();
    this.kit.dispose();
    for (const id of [...this.nodes.keys()]) this.removeNode(id);
    this.clearWalls();
    this.showOutline(null, COLOR_SELECTED);
    this.frameMaterials.dispose();
    for (const item of [this.boxGeometry, this.bottleGeometry, this.decalGeometry, this.wood, this.backWood, this.glass, this.podiumMaterial, this.hitMaterial, this.outlineMaterial, this.decalMaterial]) {
      item.dispose();
    }
    this.environment?.dispose();
    this.renderer.dispose();
  }
}

/** Orientation of a camera at `position` looking at `target` (up = +y). */
function lookRotation(position: Vector3, target: Vector3): Quaternion {
  const m = new Matrix4().lookAt(position, target, new Vector3(0, 1, 0));
  return new Quaternion().setFromRotationMatrix(m);
}

/** Shortest signed angle from `from` to `to`. */
function angleDelta(from: number, to: number): number {
  let d = (to - from) % (2 * Math.PI);
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d < -Math.PI) d += 2 * Math.PI;
  return d;
}
