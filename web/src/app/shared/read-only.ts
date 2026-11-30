/**
 * Read-only mode of the 3D views (used when looking at a friend's cellar): nothing may be moved, placed or changed.
 * The rules live here once, the components only ask.
 */

/** Racks and the door can be dragged only when arranging and not looking at somebody else's room. */
export function allowsArrange(arrange: boolean, readonly: boolean): boolean {
  return arrange && !readonly;
}

/** Tapping an empty rack slot starts placing a bottle - not allowed when read-only. */
export function allowsPlacing(readonly: boolean): boolean {
  return !readonly;
}

/**
 * Images of a friend's wines are loaded through the friend's paths. The image cache and `appAuthImage` take either a
 * plain image id (own images) or such a path, so the 3D components work unchanged.
 */
export function friendImagePath(userId: string, wineId: string, kind: 'label' | 'back' | 'bottle'): string {
  return `/api/friends/${encodeURIComponent(userId)}/wines/${wineId}/images/${kind}`;
}

/** Image of an activity in the feed. */
export function eventImagePath(userId: string, eventId: string): string {
  return `/api/friends/${encodeURIComponent(userId)}/events/${eventId}/image`;
}

/** Own images are addressed by id, images of friends by a path below /api/. */
export function imageUrlPath(idOrPath: string): string {
  return idOrPath.startsWith('/api/') ? idOrPath : `/api/images/${idOrPath}`;
}
