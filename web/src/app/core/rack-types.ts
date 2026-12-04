/** How a rack is built. Closed/Open/Metal are grids of height x width slots; Barrel is a lying wine barrel. */
export type RackType = 'Closed' | 'Open' | 'Metal' | 'Barrel';

/** Small ≈ barrique 225 l, Large ≈ 500 l. */
export type BarrelSize = 'Small' | 'Large';

export const RACK_TYPES: { value: RackType; label: string; hint: string }[] = [
  { value: 'Closed', label: 'Geschlossen', hint: 'Rückwand, Böden und Trennwände' },
  { value: 'Open', label: 'Offen', hint: 'Pfosten und Querleisten, ohne Rückwand' },
  { value: 'Metal', label: 'Metallgitter', hint: 'Metallrahmen mit Auflagestreben' },
  { value: 'Barrel', label: 'Weinfass', hint: 'Liegendes Fass mit Fachboden' },
];

export const BARREL_SIZES: { value: BarrelSize; label: string }[] = [
  { value: 'Small', label: 'Klein (Barrique, ca. 225 l)' },
  { value: 'Large', label: 'Groß (ca. 500 l)' },
];

export function rackTypeLabel(type: RackType | null | undefined): string {
  return RACK_TYPES.find((t) => t.value === (type ?? 'Closed'))!.label;
}

/** The parts of a rack that decide its shape. */
export interface RackShape {
  height?: number;
  width?: number;
  type?: RackType | null;
  barrelSize?: BarrelSize | null;
}

// Same numbers as BarrelLayout in the backend.
export const CELL_CM = 12;
export const RACK_DEPTH_CM = 38;
export const BOTTLE_CM = 8;
export const SHELF_CM = 2;
export const STAVE_CM = 3;
/** How much wider the barrel is in the middle than at its ends (per side). */
export const BULGE_CM = 4;
/** Distance between pulled-out bottles of a barrel layer (rack units), so that upright bottles do not touch. */
export const BARREL_PULL_SPACING = 1.05;
export const BARREL_DEPTH_CM = 40;
const BARREL_ROWS: Record<BarrelSize, number[]> = {
  Small: [3, 4, 5, 5, 4, 3],
  Large: [4, 5, 6, 7, 7, 6, 5, 4],
};

export function isBarrel(rack: RackShape): boolean {
  return rack.type === 'Barrel';
}

function barrelSizeOf(rack: RackShape): BarrelSize {
  return rack.barrelSize ?? 'Small';
}

export function barrelRowWidths(size: BarrelSize): number[] {
  return BARREL_ROWS[size];
}

/** Number of slots in a row (in a barrel: of that layer). */
export function rowWidth(rack: RackShape, row: number): number {
  if (!isBarrel(rack)) return row >= 1 && row <= (rack.height ?? 0) ? (rack.width ?? 0) : 0;
  return barrelRowWidths(barrelSizeOf(rack))[row - 1] ?? 0;
}

export function containsSlot(rack: RackShape, row: number, column: number): boolean {
  return column >= 1 && column <= rowWidth(rack, row);
}

export function capacityOf(rack: RackShape): number {
  return isBarrel(rack) ? barrelRowWidths(barrelSizeOf(rack)).reduce((a, b) => a + b, 0) : (rack.height ?? 0) * (rack.width ?? 0);
}

/** All slots, row by row from the top, left to right. */
export function allSlots(rack: RackShape): { row: number; column: number }[] {
  const cells: { row: number; column: number }[] = [];
  for (let row = 1; row <= (rack.height ?? 0); row++) {
    for (let column = 1; column <= rowWidth(rack, row); column++) cells.push({ row, column });
  }
  return cells;
}

/** In a barrel: whether the row lies above the shelf board. */
export function barrelIsUpper(size: BarrelSize, row: number): boolean {
  return row <= barrelRowWidths(size).length / 2;
}

/** In a barrel: layer within its compartment, counted from the bottom. */
export function barrelLayer(size: BarrelSize, row: number): number {
  const n = barrelRowWidths(size).length / 2;
  return barrelIsUpper(size, row) ? n - row + 1 : 2 * n - row + 1;
}

/** Centre of a barrel place in cm relative to the barrel axis (x right, y up). */
export function barrelCenterCm(size: BarrelSize, row: number, column: number): { x: number; y: number } {
  const n = barrelRowWidths(size).length / 2;
  const upper = barrelIsUpper(size, row);
  const fromShelf = upper ? n - row : row - n - 1;
  const y = SHELF_CM / 2 + BOTTLE_CM / 2 + (fromShelf * BOTTLE_CM * Math.sqrt(3)) / 2;
  const width = barrelRowWidths(size)[row - 1];
  return { x: (column - (width + 1) / 2) * BOTTLE_CM, y: upper ? y : -y };
}

export function barrelInnerDiameterCm(size: BarrelSize): number {
  let r = 0;
  const widths = barrelRowWidths(size);
  for (let row = 1; row <= widths.length; row++) {
    for (let column = 1; column <= widths[row - 1]; column++) {
      const { x, y } = barrelCenterCm(size, row, column);
      r = Math.max(r, Math.hypot(x, y) + BOTTLE_CM / 2 + 1);
    }
  }
  return 2 * r;
}

export function barrelOuterDiameterCm(size: BarrelSize): number {
  return Math.ceil(barrelInnerDiameterCm(size) + 2 * (STAVE_CM + BULGE_CM));
}

export function rackWidthCm(rack: RackShape): number {
  return isBarrel(rack) ? barrelOuterDiameterCm(barrelSizeOf(rack)) : (rack.width ?? 0) * CELL_CM;
}

export function rackHeightCm(rack: RackShape): number {
  return isBarrel(rack) ? barrelOuterDiameterCm(barrelSizeOf(rack)) : (rack.height ?? 0) * CELL_CM;
}

export function rackDepthCm(rack: RackShape): number {
  return isBarrel(rack) ? BARREL_DEPTH_CM : RACK_DEPTH_CM;
}

/** Centre of a slot in rack units (1 = one 12 cm cell), origin in the middle of the rack, row 1 at the top. */
export function slotCenter(rack: RackShape, row: number, column: number): { x: number; y: number } {
  if (isBarrel(rack)) {
    const c = barrelCenterCm(barrelSizeOf(rack), row, column);
    return { x: c.x / CELL_CM, y: c.y / CELL_CM };
  }
  return { x: column - 1 - ((rack.width ?? 0) - 1) / 2, y: ((rack.height ?? 0) - 1) / 2 - (row - 1) };
}

/** x of a pulled-out bottle (rack units): barrel layers spread out so the standing bottles get room; racks keep their slot. */
export function pulledX(rack: RackShape, row: number, column: number): number {
  if (!isBarrel(rack)) return slotCenter(rack, row, column).x;
  return (column - (rowWidth(rack, row) + 1) / 2) * BARREL_PULL_SPACING;
}

/** Widest a pulled-out row gets (rack units). */
export function pulledRowSpan(rack: RackShape): number {
  if (!isBarrel(rack)) return rack.width ?? 0;
  return Math.max(...barrelRowWidths(barrelSizeOf(rack))) * BARREL_PULL_SPACING;
}

/** Size of one slot in rack units (a barrel place is one bottle wide). */
export function slotSize(rack: RackShape): number {
  return isBarrel(rack) ? BOTTLE_CM / CELL_CM : 1;
}

/** The row whose slots lie closest to the height `y` (rack units, from the middle), or null outside. */
export function rowAtHeight(rack: RackShape, y: number): number | null {
  let best: number | null = null;
  let bestDistance = Infinity;
  for (let row = 1; row <= (rack.height ?? 0); row++) {
    const distance = Math.abs(slotCenter(rack, row, 1).y - y);
    if (distance < bestDistance) {
      best = row;
      bestDistance = distance;
    }
  }
  return bestDistance <= slotSize(rack) / 2 + 1e-9 ? best : null;
}

/** "Reihe 2, Spalte 3" or, in a barrel, "oben, Lage 1, Position 2". */
export function slotName(rack: RackShape, row: number, column: number): string {
  if (!isBarrel(rack)) return `Reihe ${row}, Spalte ${column}`;
  const size = barrelSizeOf(rack);
  return `${barrelIsUpper(size, row) ? 'oben' : 'unten'}, Lage ${barrelLayer(size, row)}, Position ${column}`;
}

/** "Reihe 2" or "oben, Lage 1". */
export function rowName(rack: RackShape, row: number): string {
  if (!isBarrel(rack)) return `Reihe ${row}`;
  const size = barrelSizeOf(rack);
  return `${barrelIsUpper(size, row) ? 'oben' : 'unten'}, Lage ${barrelLayer(size, row)}`;
}

/** "5 × 6" or "Weinfass klein". */
export function sizeText(rack: RackShape): string {
  if (isBarrel(rack)) return `Weinfass ${barrelSizeOf(rack) === 'Large' ? 'groß' : 'klein'}`;
  return `${(rack.height ?? 0)} × ${(rack.width ?? 0)}`;
}
