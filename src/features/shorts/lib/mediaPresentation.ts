import type { FactMedia, MediaPresentation } from '../types';

const clamp = (value: unknown, fallback: number, min: number, max: number) => typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
const fraction = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? clamp(value, 1, .1, 1) : undefined;
export function mediaPresentation(asset?: FactMedia, fallbackFit: 'cover' | 'contain' = 'contain'): MediaPresentation {
  const saved = asset?.presentation;
  return {
    fit: saved?.fit === 'cover' || saved?.fit === 'contain' ? saved.fit : fallbackFit,
    zoom: clamp(saved?.zoom, 1, .25, 4), panX: clamp(saved?.panX, 0, -100, 100), panY: clamp(saved?.panY, 0, -100, 100),
    rotation: [0, 90, 180, 270].includes(saved?.rotation) ? saved!.rotation : 0,
    flip: saved?.flip === true, showText: saved?.showText !== false,
    loop: saved?.loop !== false, playbackRate: clamp(saved?.playbackRate, 1, .25, 2), volume: clamp(saved?.volume, 1, 0, 1),
    boxWidth: fraction(saved?.boxWidth), boxHeight: fraction(saved?.boxHeight),
  };
}

export function mediaGeometry(sw: number, sh: number, w: number, h: number, framing: MediaPresentation) {
  const sideways = framing.rotation === 90 || framing.rotation === 270;
  const rw = sideways ? sh : sw, rh = sideways ? sw : sh;
  const scale = (framing.fit === 'contain' ? Math.min(w / rw, h / rh) : Math.max(w / rw, h / rh)) * framing.zoom;
  const width = rw * scale, height = rh * scale;
  const travelX = Math.abs(width - w) / 2, travelY = Math.abs(height - h) / 2;
  return { scale, width, height, travelX, travelY, offsetX: framing.panX / 100 * travelX, offsetY: framing.panY / 100 * travelY };
}
