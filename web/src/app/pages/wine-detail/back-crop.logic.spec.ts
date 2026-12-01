import { backCropSource } from './back-crop.logic';

const corners = [{ x: 0.1, y: 0.1 }, { x: 0.9, y: 0.1 }, { x: 0.9, y: 0.9 }, { x: 0.1, y: 0.9 }];

describe('backCropSource', () => {
  it('uses the original and its corners when present', () => {
    expect(backCropSource({ backImageId: 'cut', backSourceImageId: 'orig', backCorners: corners }))
      .toEqual({ imageId: 'orig', corners });
  });

  it('uses the unedited back photo of an older wine with the centred suggestion', () => {
    expect(backCropSource({ backImageId: 'raw', backSourceImageId: null, backCorners: null }))
      .toEqual({ imageId: 'raw', corners: null });
  });

  it('returns nothing without a back image', () => {
    expect(backCropSource({ backImageId: null, backSourceImageId: null, backCorners: null })).toBeNull();
    expect(backCropSource(null)).toBeNull();
  });
});
