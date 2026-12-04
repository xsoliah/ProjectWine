import { BarrelSize, RackType, capacityOf } from './rack-types';
import { BottleForm, BottleShape, Rack, RackSlot, WineType } from './models';
import { CellarRoom } from './cellar-room';
import { friendImagePath } from '../shared/read-only';

/** Friends, feed and the read-only view of other users (see the `friend-*`, `activity-feed` and `social-profile` specs). */

export interface Profile {
  userId: string;
  displayName: string;
  shareActivity: boolean;
  shareCellar: boolean;
}

export type RelationStatus = 'None' | 'RequestSent' | 'RequestReceived' | 'Friends';

export interface UserSearchResult {
  userId: string;
  displayName: string;
  status: RelationStatus;
  friendshipId: string | null;
}

export interface Friend {
  userId: string;
  displayName: string;
  since: string;
}

export interface FriendRequest {
  id: string;
  userId: string;
  displayName: string;
  createdAt: string;
}

export interface FriendRequests {
  received: FriendRequest[];
  sent: FriendRequest[];
}

export type FeedEventKind = 'Stored' | 'Drunk' | 'Gifted' | 'Sold' | 'Tasted';

export interface FeedItem {
  id: string;
  userId: string;
  displayName: string;
  kind: FeedEventKind;
  quantity: number;
  rating: number | null;
  wineName: string;
  producer: string | null;
  vintage: number | null;
  wineType: WineType | null;
  origin: string | null;
  hasLabel: boolean;
  createdAt: string;
}

export interface FeedCursor {
  before: string;
  beforeId: string;
}

export interface FeedPage {
  items: FeedItem[];
  nextCursor: FeedCursor | null;
}

export interface UserView {
  userId: string;
  displayName: string;
  status: RelationStatus;
  friendshipId: string | null;
  isSelf: boolean;
  memberSince: string | null;
  cellarShared: boolean | null;
  bottleCount: number | null;
  wineCount: number | null;
}

export interface FriendRackWine {
  id: string;
  name: string;
  producer: string | null;
  vintage: number | null;
  type: WineType;
  hasLabel: boolean;
  bottleSizeMl: number;
  bottleForm: BottleForm | null;
}

export interface FriendRackSummary {
  id: string;
  name: string;
  height: number;
  width: number;
  capacity: number;
  occupied: number;
  free: number;
}

export interface FriendCellar {
  room: CellarRoom | null;
  racks: FriendRackSummary[];
}

export interface FriendRack {
  id: string;
  name: string;
  height: number;
  width: number;
  type?: RackType;
  barrelSize?: BarrelSize | null;
  occupied: number;
  free: number;
  slots: { row: number; column: number; wine: FriendRackWine }[];
}

export interface FriendWine {
  id: string;
  name: string;
  producer: string | null;
  vintage: number | null;
  type: WineType;
  country: string | null;
  region: string | null;
  grapes: { id: string; name: string; percent: number | null }[];
  bottleSizeMl: number;
  quantity: number;
  drinkFrom: number | null;
  drinkUntil: number | null;
  drinkPeak: number | null;
  drinkSpread: number | null;
  hasLabel: boolean;
  hasBack: boolean;
  hasBottle: boolean;
  bottleForm: BottleForm | null;
  bottleShape: BottleShape | null;
}

// ----- Labels -----

export const FEED_KIND_TEXT: Record<FeedEventKind, string> = {
  Stored: 'hat eingelagert',
  Drunk: 'hat getrunken',
  Gifted: 'hat verschenkt',
  Sold: 'hat verkauft',
  Tasted: 'hat verkostet',
};

export function relationText(status: RelationStatus): string {
  switch (status) {
    case 'Friends':
      return 'befreundet';
    case 'RequestSent':
      return 'Anfrage gesendet';
    case 'RequestReceived':
      return 'Anfrage erhalten';
    default:
      return 'keine Beziehung';
  }
}

/** Number of bottles is shown for stored, drunk, gifted and sold - a tasting involves no bottle of the cellar. */
export function showsQuantity(kind: FeedEventKind): boolean {
  return kind !== 'Tasted';
}

/** The label image is not shown for tastings (they have none). */
export function showsLabel(item: FeedItem): boolean {
  return item.kind !== 'Tasted' && item.hasLabel;
}

/** "Name Jahrgang" like in the rest of the app. */
export function feedWineTitle(item: Pick<FeedItem, 'wineName' | 'vintage'>): string {
  return item.vintage === null ? item.wineName : `${item.wineName} ${item.vintage}`;
}

/** "vor 2 Stunden", "gestern" ... in German; `now` makes it testable. */
export function relativeTime(iso: string, now: Date = new Date()): string {
  const seconds = Math.round((now.getTime() - new Date(iso).getTime()) / 1000);
  if (seconds < 45) return 'gerade eben';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return minutes === 1 ? 'vor 1 Minute' : `vor ${minutes} Minuten`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? 'vor 1 Stunde' : `vor ${hours} Stunden`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'gestern';
  if (days < 7) return `vor ${days} Tagen`;
  const weeks = Math.round(days / 7);
  if (days < 30) return weeks === 1 ? 'vor 1 Woche' : `vor ${weeks} Wochen`;
  const months = Math.round(days / 30);
  if (days < 365) return months === 1 ? 'vor 1 Monat' : `vor ${months} Monaten`;
  const years = Math.round(days / 365);
  return years === 1 ? 'vor 1 Jahr' : `vor ${years} Jahren`;
}

// ----- Feed paging -----

/** Query parameters for the next page (none for the first one). */
export function cursorParams(cursor: FeedCursor | null): Record<string, string> {
  return cursor ? { before: cursor.before, beforeId: cursor.beforeId } : {};
}

/** Appends a page without repeating entries (a page reloaded after new activities must not duplicate). */
export function appendPage(current: FeedItem[], page: FeedPage): FeedItem[] {
  const known = new Set(current.map((i) => i.id));
  return [...current, ...page.items.filter((i) => !known.has(i.id))];
}

// ----- Mapping a friend's data onto the models of the own views -----

/** Rack of a friend as the own `Rack` model; label images are addressed through the friend's paths. */
export function toRack(userId: string, rack: FriendRack): Rack {
  const slots: RackSlot[] = rack.slots.map((s) => ({
    id: `${rack.id}:${s.row}:${s.column}`,
    row: s.row,
    column: s.column,
    wine: {
      id: s.wine.id,
      name: s.wine.name,
      producer: s.wine.producer,
      vintage: s.wine.vintage,
      type: s.wine.type,
      bottleSizeMl: s.wine.bottleSizeMl,
      bottleForm: s.wine.bottleForm,
      labelImageId: s.wine.hasLabel ? friendImagePath(userId, s.wine.id, 'label') : null,
    },
  }));
  return {
    id: rack.id,
    name: rack.name,
    height: rack.height,
    width: rack.width,
    capacity: capacityOf(rack),
    type: rack.type,
    barrelSize: rack.barrelSize,
    occupied: rack.occupied,
    free: rack.free,
    slots,
  };
}

export function labelPath(userId: string, wine: Pick<FriendWine, 'id' | 'hasLabel'>): string | null {
  return wine.hasLabel ? friendImagePath(userId, wine.id, 'label') : null;
}

export function backPath(userId: string, wine: Pick<FriendWine, 'id' | 'hasBack'>): string | null {
  return wine.hasBack ? friendImagePath(userId, wine.id, 'back') : null;
}
