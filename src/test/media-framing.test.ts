import { describe, expect, it } from 'vitest';
import { mediaGeometry, mediaPresentation } from '@/features/shorts/lib/mediaPresentation';
import type { FactMedia } from '@/features/shorts/types';

const asset: FactMedia = { type: 'image', url: 'media:example' };
describe('visual framing geometry', () => {
  it('fits the entire landscape image inside a portrait content area', () => {
    const framing = mediaPresentation(asset, 'contain');
    const geometry = mediaGeometry(1600, 900, 1080, 960, framing);
    expect(geometry.width).toBeLessThanOrEqual(1080);
    expect(geometry.height).toBeLessThanOrEqual(960);
    expect(geometry.width).toBeCloseTo(1080);
    expect(geometry.offsetX).toBe(0);
  });
  it('can show either cropped edge of an image that fills the frame', () => {
    const framing = mediaPresentation({ ...asset, presentation: { fit: 'cover', panX: -100 } });
    const left = mediaGeometry(1600, 900, 1080, 960, framing);
    const right = mediaGeometry(1600, 900, 1080, 960, { ...framing, panX: 100 });
    expect(1080 / 2 + left.offsetX + left.width / 2).toBeCloseTo(1080);
    expect(1080 / 2 + right.offsetX - right.width / 2).toBeCloseTo(0);
  });
  it('accounts for rotation when fitting a sideways image', () => {
    const framing = mediaPresentation({ ...asset, presentation: { fit: 'contain', rotation: 90 } });
    const geometry = mediaGeometry(1600, 900, 1080, 960, framing);
    expect(geometry.height).toBeCloseTo(960);
    expect(geometry.width).toBeCloseTo(540);
  });
  it('validates old or malformed saved framing without altering its source', () => {
    const source = { ...asset, presentation: { zoom: 100, panX: -999, playbackRate: NaN } };
    const framing = mediaPresentation(source, 'contain');
    expect(framing).toMatchObject({ fit: 'contain', zoom: 4, panX: -100, playbackRate: 1, loop: true });
    expect(source.presentation.zoom).toBe(100);
  });
});
