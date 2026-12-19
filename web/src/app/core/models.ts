import { BarrelSize, RackType } from './rack-types';
export type WineType = 'Red' | 'White' | 'Rose' | 'Sparkling' | 'Dessert' | 'Fortified' | 'Other';
export type BottleForm = 'Bordeaux' | 'Burgundy' | 'Champagne' | 'Flute' | 'Port' | 'Bocksbeutel';
export type ConsumptionKind = 'Drunk' | 'Sold' | 'Gifted';
export type LookupSource = 'Cellar' | 'Catalog' | 'External' | 'None';

export interface Wine {
  id: string;
  barcode: string | null;
  name: string;
  producer: string | null;
  vintage: number | null;
  type: WineType;
  country: OriginRef | null;
  region: OriginRef | null;
  /** Grape varieties in the wine's order. */
  grapes: WineGrape[];
  /** Two or more grape varieties. */
  isCuvee: boolean;
  bottleSizeMl: number;
  /** Chosen bottle form; null/absent = automatic (follows the wine type). */
  bottleForm?: BottleForm | null;
  quantity: number;
  /** Rack slots holding bottles of this wine (sorted by rack name, row, column). */
  slots: SlotLocation[];
  /** Bottles in the cellar that lie in no rack slot. */
  unplacedCount: number;
  /** Extracted label (standard 3:4 format); load with appAuthImage. */
  labelImageId?: string | null;
  /** Original photo the label was cut from (only for the corner editor). */
  labelSourceImageId?: string | null;
  labelCorners?: LabelPoint[] | null;
  /** Bottle cut out of the original photo (transparent PNG); load with appAuthImage. */
  bottleImageId?: string | null;
  /** Measured bottle: profile and label placement; null shows the standard bottle. */
  bottleShape?: BottleShape | null;
  /** Back label, cut out like the front label (or an unedited photo of an older wine); load with appAuthImage. */
  backImageId?: string | null;
  backSourceImageId?: string | null;
  backCorners?: LabelPoint[] | null;
  drinkFrom: number | null;
  drinkUntil: number | null;
  /** Best drinking year and spread (years) of the drinking curve; both or none. */
  drinkPeak?: number | null;
  drinkSpread?: number | null;
  purchasePrice: number | null;
  notes: string | null;
  /** The shared catalog wine holding the master data (drinking window, label, …) for all owners. */
  catalogWineId?: string | null;
  /** Only after submitting a label: whether it replaced the catalog label, with a message for the user. */
  submission?: LabelSubmission | null;
  /** After accepting a draft made from a shelf photo: bottles placed into the photographed slots / not placed. */
  shelfPlaced?: number | null;
  shelfNotPlaced?: number | null;
}

export interface LabelSubmission {
  accepted: boolean;
  score: number | null;
  previousScore: number | null;
  message: string;
}

/** A wine of the shared catalog; ownWineId/ownQuantity describe the current user's cellar entry, if any. */
export interface CatalogWine {
  id: string;
  barcode: string | null;
  name: string;
  producer: string | null;
  vintage: number | null;
  type: WineType;
  country: OriginRef | null;
  region: OriginRef | null;
  grapes: WineGrape[];
  bottleSizeMl: number;
  bottleForm: BottleForm | null;
  drinkFrom: number | null;
  drinkUntil: number | null;
  labelImageId: string | null;
  ownWineId: string | null;
  ownQuantity: number;
  score: number;
}

export interface AddToCellarRequest {
  quantity: number;
  purchasePrice: number | null;
  notes: string | null;
}

export type SaveWineRequest = Omit<Wine, 'id' | 'catalogWineId' | 'submission' | 'country' | 'region' | 'grapes' | 'isCuvee' | 'slots' | 'unplacedCount' | 'labelImageId' | 'labelSourceImageId' | 'labelCorners' | 'bottleImageId' | 'bottleShape' | 'backImageId' | 'backSourceImageId' | 'backCorners'> & {
  countryId: string | null;
  regionId: string | null;
  grapes: WineGrapeRequest[];
  /** Typed names without an id: the API reuses similar entries and creates what is missing. */
  countryName?: string | null;
  regionName?: string | null;
};

/** Initial values for the wine form: origin is given by name and resolved against the origin list. */
export type WineFormInitial = Partial<Omit<SaveWineRequest, 'countryId' | 'regionId' | 'grapes'>> & {
  country?: string | null;
  region?: string | null;
  /** Grapes by name, resolved against the user's grape list (unknown names are offered for creation). */
  grapes?: GrapeEntry[];
};

export interface WineQuery {
  search: string;
  type: WineType | null;
}

export interface ConsumeRequest {
  kind: ConsumptionKind;
  quantity: number;
  date: string;
  counterparty: string | null;
  price: number | null;
  rating: number | null;
  tastingNote: string | null;
}

export interface ArchiveEntry {
  id: string;
  wineId: string;
  wineName: string;
  producer: string | null;
  vintage: number | null;
  wineType: WineType;
  kind: ConsumptionKind;
  quantity: number;
  date: string;
  counterparty: string | null;
  price: number | null;
  rating: number | null;
  tastingNote: string | null;
  /** Slots freed automatically because not enough bottles were unplaced. */
  freedSlots?: SlotLocation[] | null;
}

export interface UpdateArchiveEntryRequest {
  rating: number | null;
  tastingNote: string | null;
  counterparty: string | null;
  price: number | null;
}

export interface WineDraft {
  name: string | null;
  producer: string | null;
  vintage: number | null;
  type: WineType | null;
  region: string | null;
  country: string | null;
  grapes: string | null;
  bottleSizeMl: number | null;
}

export interface BarcodeLookupResult {
  barcode: string;
  source: LookupSource;
  existingWine: Wine | null;
  /** Found in the shared catalog (another user's wine): it can be taken over without a photo. */
  catalogWine?: CatalogWine | null;
  draft: WineDraft | null;
  /** Own country matching draft.country (case-insensitive), if any. */
  draftCountryId?: string | null;
  /** Grapes of the draft, split and matched to own varieties where the name exists. */
  draftGrapes?: DraftGrape[] | null;
}

export interface TokenResponse {
  tokenType: string;
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
}

export interface OriginRef {
  id: string;
  name: string;
}

export interface Alias {
  id: string;
  name: string;
}

export interface Region {
  id: string;
  name: string;
  /** Wines of this region including its sub-regions. */
  wineCount: number;
  directWineCount: number;
  /** Parent region in the same country; null = top level. */
  parentRegionId: string | null;
  aliases: Alias[];
}

export interface Country {
  id: string;
  name: string;
  wineCount: number;
  regions: Region[];
  aliases: Alias[];
}

export type StatisticsGrouping = 'Type' | 'Country' | 'Region' | 'Producer' | 'Grape';

export interface StatisticsTotals {
  bottles: number;
  wines: number;
  totalValue: number;
  winesWithoutPrice: number;
}

export interface StatisticsSegment {
  /** Wine type name, country/region id, normalized producer, 'none', 'none:<countryId>' or 'other'. */
  key: string;
  label: string;
  bottles: number;
  percent: number;
  isUnknown: boolean;
  /** Only for the 'other' ("Sonstige") segment. */
  children: StatisticsSegment[] | null;
}

export interface Statistics {
  totals: StatisticsTotals;
  groupBy: StatisticsGrouping;
  /** Set in the country drill-down. */
  country: OriginRef | null;
  segments: StatisticsSegment[];
  /** 'cuvee' in the cuvée drill-down (compositions). */
  drillDown?: string | null;
}

export interface WineGrape {
  id: string;
  name: string;
  percent: number | null;
}

export interface WineGrapeRequest {
  grapeId: string;
  percent: number | null;
}

/** A grape in the wine form: by name, with optional share. */
export interface GrapeEntry {
  name: string;
  percent: number | null;
}

export interface DraftGrape {
  name: string;
  grapeId: string | null;
}

export interface GrapeVariety {
  id: string;
  name: string;
  wineCount: number;
}

// ----- Wine racks -----

/** Where one bottle lies: row 1 is the top row, column 1 the left column. */
export interface SlotLocation {
  slotId: string;
  rackId: string;
  rackName: string;
  row: number;
  column: number;
}

export interface RackSummary {
  id: string;
  name: string;
  height: number;
  width: number;
  /** How the rack is built; missing = Closed. */
  type?: RackType;
  /** Size of a barrel (type Barrel only). */
  barrelSize?: BarrelSize | null;
  capacity: number;
  occupied: number;
  free: number;
}

export interface RackWine {
  id: string;
  name: string;
  producer: string | null;
  vintage: number | null;
  type: WineType;
  bottleSizeMl?: number;
  bottleForm?: BottleForm | null;
  /** Label image of the wine (load via ImageCache); null if it has none. */
  labelImageId?: string | null;
}

export interface RackSlot {
  id: string;
  row: number;
  column: number;
  wine: RackWine;
}

/** A rack with its occupied slots (free slots are not listed). */
export interface Rack extends RackSummary {
  slots: RackSlot[];
}

export interface SuggestedSlot {
  rackId: string;
  rackName: string;
  row: number;
  column: number;
}

/** Proposed free slots for the requested bottles; `unplaceable` bottles find no room. */
export interface PlacementSuggestion {
  wineId: string;
  requested: number;
  slots: SuggestedSlot[];
  unplaceable: number;
  reason: string;
}

export interface PlaceBottleTarget {
  rackId: string;
  row: number;
  column: number;
}

export interface SaveRackRequest {
  name: string;
  height: number;
  width: number;
  type?: RackType;
  barrelSize?: BarrelSize | null;
}

// ----- Photo capture and label images -----

/** A corner of the label, normalized 0..1 (x from the left, y from the top). */
export interface LabelPoint {
  x: number;
  y: number;
}

/** A point of the bottle wall: height 0 (base) to 1 (mouth), radius as a share of the bottle height. */
export interface BottleProfilePoint {
  height: number;
  radius: number;
}

/**
 * Where the label sits on the bottle: heights of its upper and lower edge (0 = base, 1 = mouth), its width as a share
 * of the body diameter, and the turn of its centre around the bottle in radians (0 = facing the viewer).
 */
export interface BottleLabelPlacement {
  top: number;
  bottom: number;
  widthFraction: number;
  centerAngle: number;
}

/** Bottle measurements ("Flaschenmaß"); the outline lies on the original photo like the label corners. */
export interface BottleShape {
  profile: BottleProfilePoint[];
  label: BottleLabelPlacement;
  outline?: LabelPoint[] | null;
  /** The bottle was not detected reliably ("Flasche prüfen"). */
  needsReview: boolean;
}

/** Adjusts the bottle: a new outline (optional) and the label placement. */
export interface SetBottleShapeRequest {
  outline: LabelPoint[] | null;
  label: BottleLabelPlacement;
}

export type CaptureStatus ='Pending' | 'Researching' | 'Ready' | 'Failed';
export type CaptureTarget = 'Cellar' | 'Tasting' | 'Watchlist';
export type FieldSource = 'Label' | 'Web' | 'Estimate' | 'Derived';

export interface CaptureQuota {
  limit: number;
  used: number;
  remaining: number;
  enabled: boolean;
}

export interface CaptureCounts {
  ready: number;
  total: number;
  /** Shelf photos on the server not turned into a wine yet. */
  shelfPhotos?: number;
}

// ----- Shelf photos (quick capture in the cellar) -----

export interface ShelfSlot {
  row: number;
  column: number;
}

export type ShelfPhotoState = 'Open' | 'Researching' | 'Ready' | 'Failed';

export interface ShelfPhoto {
  id: string;
  clientId: string;
  rackId: string | null;
  rackName: string | null;
  slots: ShelfSlot[];
  bottleCount: number;
  frontImageId: string;
  backImageId: string | null;
  barcode: string | null;
  capturedAt: string;
  state: ShelfPhotoState;
  draftId: string | null;
  name: string | null;
  vintage: number | null;
  error: string | null;
}

export interface StartShelfResearchResult {
  started: ShelfPhoto[];
  notStarted: number;
  message: string | null;
}

export interface ShelfPlacementResult {
  wine: Wine;
  placed: number;
  notPlaced: number;
}

export interface CaptureSummary {
  id: string;
  status: CaptureStatus;
  frontImageId: string;
  labelPreviewImageId: string | null;
  name: string | null;
  vintage: number | null;
  bottleCount: number;
  error: string | null;
  createdAt: string;
  target?: CaptureTarget;
}

export interface Field<T> {
  value: T;
  source: FieldSource;
}

export interface CaptureGrape {
  name: string;
  percent: number | null;
  source: FieldSource;
  grapeId: string | null;
}

export interface WebSource {
  title: string;
  url: string;
}

export interface CaptureDetail {
  summary: CaptureSummary;
  backImageId: string | null;
  userNote: string | null;
  labelCorners: LabelPoint[] | null;
  labelCornersDetected: boolean;
  researchSummary: string | null;
  nothingFoundOnWeb: boolean;
  name: Field<string> | null;
  producer: Field<string> | null;
  vintage: Field<number> | null;
  type: Field<WineType> | null;
  country: Field<string> | null;
  region: Field<string> | null;
  bottleSizeMl: Field<number> | null;
  drinkFrom: Field<number> | null;
  drinkUntil: Field<number> | null;
  drinkPeak: Field<number> | null;
  drinkSpread: Field<number> | null;
  barcode: Field<string> | null;
  notes: Field<string> | null;
  grapes: CaptureGrape[];
  sources: WebSource[];
  countryId: string | null;
  regionId: string | null;
  existingWine: Wine | null;
  /** Not in the own cellar, but already in the shared catalog. */
  catalogMatch?: CatalogWine | null;
  bottleImageId?: string | null;
  bottleShape?: BottleShape | null;
  alcoholPercent?: Field<number> | null;
}

export interface AcceptCaptureRequest {
  wineId?: string;
  addToWineId?: string;
  count?: number;
}

export interface OriginMatch {
  id: string;
  name: string;
}

/** What saving with typed names would do (nothing is created by asking). */
export interface ResolvedOrigin {
  country: OriginMatch | null;
  newCountry: string | null;
  countrySuggestion: OriginMatch | null;
  region: OriginMatch | null;
  newRegion: string | null;
  /** Parent that is reused or created for a split name like "Bolgheri (Toskana)". */
  newRegionParent: string | null;
  regionSuggestion: OriginMatch | null;
}

// ----- Tasting book -----

export interface TastingGrape {
  id: string;
  name: string;
  percent: number | null;
}

export interface Tasting {
  id: string;
  producer: string | null;
  name: string | null;
  vintage: number | null;
  alcoholPercent: number | null;
  type: WineType | null;
  grapes: TastingGrape[];
  rating: number | null;
  note: string | null;
  /** UTC instant of the tasting (ISO). */
  tastedAt: string;
  createdAt: string;
  catalogWineId?: string | null;
  /** Label of the linked catalog wine; load with appAuthImage. */
  labelImageId?: string | null;
  /** 'Cellar': read-only entry derived from a bottle drunk from the cellar; edited via the archive. */
  source?: TastingSource;
  archiveEntryId?: string | null;
}

export type TastingSource = 'Tasting' | 'Cellar';

export interface SaveTastingRequest {
  producer: string | null;
  name: string | null;
  vintage: number | null;
  alcoholPercent: number | null;
  type: WineType | null;
  grapes: WineGrapeRequest[];
  rating: number | null;
  note: string | null;
  /** UTC instant (ISO); null = now. */
  tastedAt: string | null;
  fromCaptureId?: string | null;
  catalogWineId?: string | null;
}

export type TastingSuggestionSource = 'Tasting' | 'Cellar' | 'Archive' | 'Catalog' | 'Web';

/** A wine identified from typed text by the AI search (grapes by name). */
export interface TastingLookup {
  producer: string | null;
  name: string | null;
  vintage: number | null;
  alcoholPercent: number | null;
  type: WineType | null;
  grapes: { name: string; percent: number | null }[];
  summary: string | null;
}

export interface TastingSuggestion {
  producer: string | null;
  name: string | null;
  vintage: number | null;
  alcoholPercent: number | null;
  type: WineType | null;
  grapes: TastingGrape[];
  source: TastingSuggestionSource;
  score: number;
  catalogWineId?: string | null;
  labelImageId?: string | null;
}

/** An entry on the watchlist ("Merkliste") with the catalog wine it names. */
export interface WatchlistEntry {
  id: string;
  wine: CatalogWine;
  note: string | null;
  createdAt: string;
}

/** Either an existing catalog wine or new master data; fromCaptureId takes over a photo draft with target "Watchlist". */
export interface AddToWatchlistRequest {
  catalogWineId?: string | null;
  wine?: SaveWineRequest | null;
  note?: string | null;
  fromCaptureId?: string | null;
}
