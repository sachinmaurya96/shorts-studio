import { mediaGeometry } from './mediaPresentation';
import type { MediaPresentation } from '../types';

export function drawFitted(ctx: CanvasRenderingContext2D, source: CanvasImageSource, sw: number, sh: number, x: number, y: number, w: number, h: number, fit: 'cover' | 'contain' = 'cover', mirror = false, zoom = 1) {
  if (!sw || !sh) return;
  const scale = (fit === 'cover' ? Math.max(w / sw, h / sh) : Math.min(w / sw, h / sh)) * zoom;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  if (mirror) { ctx.translate(x + w, y); ctx.scale(-1, 1); x = 0; y = 0; }
  ctx.drawImage(source, x + (w - sw * scale) / 2, y + (h - sh * scale) / 2, sw * scale, sh * scale);
  ctx.restore();
}
export function sourceSize(source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement): [number, number] {
  if (source instanceof HTMLVideoElement) return [source.videoWidth, source.videoHeight];
  if (source instanceof HTMLImageElement) return [source.naturalWidth, source.naturalHeight];
  return [source.width, source.height];
}

export function drawMedia(ctx: CanvasRenderingContext2D, source: CanvasImageSource, sw: number, sh: number, w: number, h: number, framing: MediaPresentation) {
  if (!sw || !sh || !w || !h) return;
  const geometry = mediaGeometry(sw, sh, w, h, framing);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
  ctx.translate(w / 2 + geometry.offsetX, h / 2 + geometry.offsetY);
  ctx.scale(framing.flip ? -1 : 1, 1);
  ctx.rotate(framing.rotation * Math.PI / 180);
  ctx.scale(geometry.scale, geometry.scale);
  ctx.drawImage(source, -sw / 2, -sh / 2, sw, sh);
  ctx.restore();
}
