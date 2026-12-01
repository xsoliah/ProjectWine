import { LabelPoint, Wine } from '../../core/models';

/** What the back-label corner editor opens on: the stored original, or an older wine's unedited back photo. */
export interface BackCropSource {
  imageId: string;
  corners: LabelPoint[] | null;
}

export function backCropSource(wine: Pick<Wine, 'backImageId' | 'backSourceImageId' | 'backCorners'> | null | undefined): BackCropSource | null {
  const imageId = wine?.backSourceImageId ?? wine?.backImageId;
  if (!wine || !imageId) return null;
  // Corners only belong to the original; an unedited photo starts from the centred suggestion.
  return { imageId, corners: wine.backSourceImageId ? (wine.backCorners ?? null) : null };
}
