import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  DirectionalLight,
  HemisphereLight,
  PMREMGenerator,
  PerspectiveCamera,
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
import { GlassTint } from '../core/glass-tint';
import { GlassTintService } from '../core/glass-tint.service';
import { ImageCache } from '../core/images';
import { Rack, RackSlot } from '../core/models';
import { Icon } from './icon';
import { allowsPlacing } from './read-only';
import {
  FOCUS_DURATION_MS,
  FOCUS_INSET,
  NEIGHBOR_DURATION_MS,
  PULL_DURATION_MS,
  easeOutCubic,
  focusDistance,
  focusTarget,
  tapAction,
} from './rack-3d-look';
import { PULL_OVERHANG, RACK_BOARD, RACK_CELL, RACK_DEPTH, RackKit, RackModel } from './rack-model';
import { frameDepth, frameHeight } from './rack-frame';
import { CELL_CM, pulledRowSpan, rackWidthCm } from '../core/rack-types';

/** Pointer movement (px) up to which a press counts as a tap, not as rotating. */
const TAP_TOLERANCE = 6;
/** Horizontal swipe (px, within SWIPE_MAX_MS) that moves to the neighbouring bottle while a bottle is focused. */
const SWIPE_MIN = 40;
const SWIPE_MAX_MS = 500;
const MAX_AZIMUTH = (45 * Math.PI) / 180;
const MAX_TILT = (25 * Math.PI) / 180;

/** Camera as the point it looks at, the direction toward the camera and the distance. */
interface CameraPose {
  target: Vector3;
  direction: Vector3;
  distance: number;
  /** Share of the view's height at the bottom that is covered (the picture is centred above it). */
  inset: number;
}

/** 3D view of one rack (WebGL via three.js). Tapping a bottle or slot selects its row, whose bottles slide out. */
@Component({
  selector: 'app-rack-3d',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <canvas #canvas aria-hidden="true"></canvas>
    <button type="button" class="btn btn-small reset" (click)="resetView()">
      <app-icon name="reset" /> Ansicht zurücksetzen
    </button>
    <p class="help muted" aria-hidden="true">Ziehen zum Drehen, Zwei-Finger-Geste oder Mausrad zum Zoomen, Tippen wählt eine Reihe, Tippen ins Leere fährt sie wieder ein.</p>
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
    canvas {
      display: block;
      width: 100%;
      height: 100%;
      cursor: pointer;
    }
    .reset {
      position: absolute;
      top: var(--space-2);
      right: var(--space-2);
    }
    .help {
      position: absolute;
      left: var(--space-3);
      bottom: var(--space-2);
      margin: 0;
      font-size: 0.8125rem;
      pointer-events: none;
    }
  `,
})
export class Rack3d {
  readonly rack = input.required<Rack>();
  readonly selectedRow = input<number | null>(null);
  readonly rowSelected = output<number>();
  /** Id of the slot whose bottle the camera zooms onto (its row must be the selected one); null = row view. */
  readonly focusedSlot = input<string | null>(null);
  /** A pulled-out bottle of the selected row was tapped. */
  readonly bottleTapped = output<RackSlot>();
  /** Tap on empty space, or on the selected row, while a bottle is focused. */
  readonly emptyTapped = output<void>();
  /** Looking at a friend's rack: tapping a free slot (placing a bottle) does nothing. */
  readonly readonly = input(false);
  /** Tap on empty space, or on a free slot of the selected row, in the row view: the row wants to slide back in. */
  readonly rowDeselected = output<void>();
  /** Horizontal swipe while a bottle is focused: wants the previous/next bottle. */
  readonly swipe = output<'prev' | 'next'>();
  /** "Ansicht zurücksetzen" was used while a bottle is focused. */
  readonly viewReset = output<void>();
  /** The browser dropped the WebGL context: the page switches to the grid. */
  readonly contextLost = output<void>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly ready = signal(false);

  private renderer!: WebGLRenderer;
  private scene!: Scene;
  private camera!: PerspectiveCamera;
  private controls!: OrbitControls;
  private observer?: ResizeObserver;
  private frame = 0;
  private startDistance = 10;

  private readonly images = inject(ImageCache);
  private readonly glassTint = inject(GlassTintService);
  private readonly kit = new RackKit(this.images, () => this.requestRender());
  private readonly model = new RackModel(this.kit);
  private built = false;
  private environment?: Texture;
  private animFrame = 0;
  private lastTick = 0;
  private disposed = false;
  private readonly reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  private pointerStart: { x: number; y: number; time: number } | null = null;
  /** Camera move in progress (to a bottle, to the next bottle, or back to the row view). */
  private cameraMove: { from: CameraPose; to: CameraPose; start: number; duration: number } | null = null;
  /** Row-view camera remembered while a bottle is focused. */
  private savedView: CameraPose | null = null;
  private focused = false;
  private minDistance = 1;
  private readonly raycaster = new Raycaster();
  /** True once the user rotated or zoomed; until then the camera follows size changes (e.g. the row panel). */
  private userMoved = false;

  constructor() {
    afterNextRender(() => this.init());

    effect(() => {
      const rack = this.rack();
      const row = this.selectedRow();
      const tint = this.glassTint.tint();
      if (!this.ready()) return;
      this.sync(rack, row, tint);
    });

    effect(() => {
      const rack = this.rack();
      const id = this.focusedSlot();
      if (!this.ready()) return;
      this.applyFocus(rack, id);
    });

    inject(DestroyRef).onDestroy(() => this.dispose());
  }

  /** Back to the start view: the whole rack from the front. While a bottle is focused the page is asked to leave the focus first. */
  resetView(): void {
    if (!this.camera) return;
    if (this.focused) {
      this.savedView = null;
      this.viewReset.emit();
      return;
    }
    this.cameraMove = null;
    // An interrupted move back from a bottle may have left the picture shifted for the description sheet.
    this.currentInset = 0;
    this.updateViewOffset();
    this.controls.target.set(0, 0, 0);
    this.camera.position.set(0, 0, this.startDistance);
    this.controls.update();
    this.userMoved = false;
    this.requestRender();
  }

  // ----- Zooming onto a bottle -----

  private focusedId: string | null = null;

  private applyFocus(rack: Rack, id: string | null): void {
    const slot = id ? (rack.slots.find((s) => s.id === id) ?? null) : null;
    if (!slot) {
      if (this.focused) this.leaveFocus();
      return;
    }
    if (this.focused && this.focusedId === slot.id) return;
    const wasFocused = this.focused;
    if (!wasFocused) this.savedView = this.currentPose();
    this.focused = true;
    this.focusedId = slot.id;
    this.controls.enableRotate = false;
    this.controls.minDistance = 1.5;
    const { x, y, zShift, floorY } = this.model.pulledCenter(slot.row, slot.column);
    const scale = rackBottleScale(slot.wine.bottleSizeMl);
    const target = focusTarget(x, y, scale, floorY);
    target.z += zShift;
    this.moveCamera(
      {
        target: new Vector3(target.x, target.y, target.z),
        direction: new Vector3(0, 0, 1),
        distance: focusDistance(this.camera.fov, scale, FOCUS_INSET),
        inset: FOCUS_INSET,
      },
      wasFocused ? NEIGHBOR_DURATION_MS : FOCUS_DURATION_MS,
    );
  }

  private leaveFocus(): void {
    this.focused = false;
    this.focusedId = null;
    this.controls.enableRotate = true;
    this.controls.minDistance = this.minDistance;
    const back = this.savedView ?? {
      target: new Vector3(0, 0, 0),
      direction: new Vector3(0, 0, 1),
      distance: this.startDistance,
      inset: 0,
    };
    this.savedView = null;
    this.moveCamera(back, FOCUS_DURATION_MS);
  }

  private currentPose(): CameraPose {
    const target = this.controls.target.clone();
    const offset = this.camera.position.clone().sub(target);
    const distance = offset.length();
    return { target, direction: distance > 0 ? offset.divideScalar(distance) : new Vector3(0, 0, 1), distance, inset: this.currentInset };
  }

  private currentInset = 0;

  /** Moves the camera to a pose, smoothly (or at once with reduced motion). */
  private moveCamera(to: CameraPose, duration: number): void {
    if (this.reducedMotion || duration <= 0) {
      this.cameraMove = null;
      this.applyPose(to);
      return;
    }
    this.cameraMove = { from: this.currentPose(), to, start: performance.now(), duration };
    this.startAnimation();
  }

  private applyPose(pose: CameraPose): void {
    this.camera.position.copy(pose.direction).multiplyScalar(pose.distance).add(pose.target);
    this.controls.target.copy(pose.target);
    this.currentInset = pose.inset;
    this.updateViewOffset();
    this.controls.update();
    this.requestRender();
  }

  /** Shifts the picture up so that its centre lies in the free part of the view above the description sheet. */
  private updateViewOffset(): void {
    const { clientWidth: w, clientHeight: h } = this.host.nativeElement;
    if (this.currentInset > 0.001 && w > 0 && h > 0) {
      this.camera.setViewOffset(w, h, 0, Math.round((h * this.currentInset) / 2), w, h);
    } else if (this.camera.view?.enabled) {
      this.camera.clearViewOffset();
    }
  }

  /** Advances the camera move by the time `now`; true while it is still running. */
  private stepCamera(now: number): boolean {
    const move = this.cameraMove;
    if (!move) return false;
    const t = Math.min(1, (now - move.start) / move.duration);
    const e = easeOutCubic(t);
    this.applyPose({
      target: move.from.target.clone().lerp(move.to.target, e),
      direction: move.from.direction.clone().lerp(move.to.direction, e).normalize(),
      distance: move.from.distance + (move.to.distance - move.from.distance) * e,
      inset: move.from.inset + (move.to.inset - move.from.inset) * e,
    });
    if (t >= 1) this.cameraMove = null;
    return t < 1;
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
    const room = new RoomEnvironment();
    this.environment = pmrem.fromScene(room, 0.04).texture;
    this.scene.environment = this.environment;
    room.dispose();
    pmrem.dispose();
    this.scene.add(new HemisphereLight(0xfff4e0, 0x3a2a20, 0.5));
    const sun = new DirectionalLight(0xffffff, 1.4);
    sun.position.set(4, 6, 10);
    this.scene.add(sun);
    this.scene.add(this.model);

    this.camera = new PerspectiveCamera(35, 1, 0.1, 1000);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enablePan = false;
    this.controls.enableDamping = false;
    this.controls.minAzimuthAngle = -MAX_AZIMUTH;
    this.controls.maxAzimuthAngle = MAX_AZIMUTH;
    this.controls.minPolarAngle = Math.PI / 2 - MAX_TILT;
    this.controls.maxPolarAngle = Math.PI / 2 + MAX_TILT;
    this.controls.addEventListener('change', () => this.requestRender());
    // Only real rotating or zooming counts as "moved", not a plain tap (which also fires start/end).
    let interacting = false;
    this.controls.addEventListener('start', () => (interacting = true));
    this.controls.addEventListener('end', () => (interacting = false));
    this.controls.addEventListener('change', () => {
      if (interacting) this.userMoved = true;
    });

    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('webglcontextlost', this.onContextLost);

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(this.host.nativeElement);
    this.resize();
    this.ready.set(true);
  }

  private readonly onContextLost = (event: Event) => {
    event.preventDefault();
    this.contextLost.emit();
  };

  private readonly onPointerDown = (event: PointerEvent) => {
    if (!event.isPrimary) {
      this.pointerStart = null; // a second finger (pinch) is no tap and no swipe
      return;
    }
    this.pointerStart = { x: event.clientX, y: event.clientY, time: performance.now() };
  };

  private readonly onPointerUp = (event: PointerEvent) => {
    const start = this.pointerStart;
    this.pointerStart = null;
    if (!start || !this.built || !event.isPrimary) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;

    // A quick horizontal swipe moves to the neighbouring bottle while one is focused.
    if (this.focused && Math.abs(dx) >= SWIPE_MIN && Math.abs(dx) > 1.5 * Math.abs(dy) && performance.now() - start.time <= SWIPE_MAX_MS) {
      this.swipe.emit(dx < 0 ? 'next' : 'prev');
      return;
    }
    if (Math.hypot(dx, dy) > TAP_TOLERANCE) return;

    const rect = this.canvas().nativeElement.getBoundingClientRect();
    const pointer = new Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(pointer, this.camera);
    const bottle = this.model.hitBottle(this.raycaster.ray);
    if (bottle) {
      this.bottleTapped.emit(bottle.slot);
      return;
    }
    const row = this.model.hitRow(this.raycaster);
    const action = tapAction(row, this.model.selectedRow, this.focused);
    if (action === 'empty') {
      if (allowsPlacing(this.readonly())) this.emptyTapped.emit();
    }
    else if (action === 'deselect') this.rowDeselected.emit();
    else if (action === 'select' && row !== null) this.rowSelected.emit(row);
  };

  private resize(): void {
    const { clientWidth, clientHeight } = this.host.nativeElement;
    if (clientWidth === 0 || clientHeight === 0) return;
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
    this.updateViewOffset();
    if (this.built) this.fitCamera(this.rack(), !this.userMoved);
    this.requestRender();
  }

  /** Distance at which the whole front of the rack fits into the view. */
  private fitCamera(rack: Rack, moveCamera: boolean): void {
    const halfFov = ((this.camera.fov / 2) * Math.PI) / 180;
    // Room above and below: bottles of the top/bottom row stand up beyond the rack when their row is selected.
    const height = frameHeight(rack) + 2 * PULL_OVERHANG;
    const width = Math.max(rackWidthCm(rack) / CELL_CM, pulledRowSpan(rack)) + RACK_BOARD;
    const byHeight = height / 2 / Math.tan(halfFov);
    const byWidth = width / 2 / (Math.tan(halfFov) * this.camera.aspect);
    this.startDistance = Math.max(byHeight, byWidth) * 1.1 + frameDepth(rack) / 2;
    this.minDistance = Math.max(RACK_DEPTH, this.startDistance * 0.2);
    this.controls.minDistance = this.focused ? 1.5 : this.minDistance;
    this.controls.maxDistance = this.startDistance * 1.6;
    if (moveCamera && !this.focused) this.resetView();
  }

  /** Rebuilds the frame when the size changed, then places bottles, labels and the row highlight. */
  private sync(rack: Rack, selectedRow: number | null, tint: GlassTint): void {
    const rebuilt = this.model.sync(rack, selectedRow, tint, this.reducedMotion);
    this.built = true;
    if (rebuilt) this.fitCamera(rack, true);
    this.startAnimation();
    this.requestRender();
  }

  /** Runs only while a row is moving; the scene is otherwise rendered on demand. */
  private startAnimation(): void {
    if (this.disposed) return;
    if (!this.needsAnimation()) return;
    if (this.animFrame) return;
    this.lastTick = performance.now();
    this.animFrame = requestAnimationFrame(this.tick);
  }

  private needsAnimation(): boolean {
    return this.cameraMove !== null || this.model.animating;
  }

  private readonly tick = (now: number) => {
    this.animFrame = 0;
    if (this.disposed) return;
    const step = Math.min(0.1, (now - this.lastTick) / PULL_DURATION_MS);
    this.lastTick = now;
    this.model.step(step);
    this.stepCamera(now);
    this.requestRender();
    if (this.needsAnimation()) this.animFrame = requestAnimationFrame(this.tick);
  };

  /** Renders on demand (camera, selection or data changed), not in a loop. */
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
    cancelAnimationFrame(this.animFrame);
    this.observer?.disconnect();
    if (!this.renderer) return;
    const canvas = this.canvas().nativeElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('pointerup', this.onPointerUp);
    canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.controls.dispose();
    this.model.dispose();
    this.kit.dispose();
    this.environment?.dispose();
    this.renderer.dispose();
  }
}
