import type { Fact, StudioSettings, MediaPresentation } from '../types';
import { drawFitted, drawMedia, sourceSize } from './canvas';
import { fontFamilies, videoThemes } from './themes';

export const SHORTS_WIDTH = 1080;
export const SHORTS_HEIGHT = 1920;

export function wrapText(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.split(/\s+/)) {
      for (const part of word.match(/.{1,24}/gu) || ['']) {
        const next = line ? `${line} ${part}` : part;
        if (ctx.measureText(next).width > width && line) { lines.push(line); line = part; }
        else line = next;
      }
    }
    lines.push(line);
  }
  return lines;
}

type CameraSource = HTMLVideoElement | HTMLCanvasElement | null;
function camera(ctx: CanvasRenderingContext2D, source: CameraSource, x: number, y: number, w: number, h: number, settings: StudioSettings) {
  ctx.fillStyle = '#171e2c'; ctx.fillRect(x, y, w, h);
  const ready = source && (!(source instanceof HTMLVideoElement) || source.readyState >= 2);
  const [sw, sh] = source ? sourceSize(source) : [0, 0];
  if (source && ready && sw && sh) {
    ctx.save(); ctx.filter = `brightness(${settings.cameraBrightness})`;
    drawFitted(ctx, source, sw, sh, x, y, w, h, 'cover', settings.mirror, settings.cameraZoom);
    ctx.restore();
  } else {
    ctx.fillStyle = '#29364b';
    ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2 - Math.min(w, h) * .09, Math.min(w, h) * .1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2 + Math.min(w, h) * .14, Math.min(w, h) * .19, Math.min(w, h) * .13, 0, Math.PI, 0); ctx.fill();
    if (w > 400) {
      ctx.textAlign = 'center'; ctx.font = '500 30px Inter, sans-serif'; ctx.fillStyle = '#94a3b8';
      ctx.fillText('Your camera appears here', x + w / 2, y + h / 2 + Math.min(w, h) * .34);
      ctx.textAlign = 'left';
    }
  }
}

export function renderShorts(ctx: CanvasRenderingContext2D, options: {
  fact: Fact; settings: StudioSettings; camera: CameraSource;
  media: HTMLImageElement | HTMLVideoElement | null; background: HTMLImageElement | null;
  index: number; total: number; framing?: MediaPresentation;
}) {
  const { fact, settings, index, total } = options;
  const { layout } = settings;
  const theme = videoThemes[settings.theme];
  const w = SHORTS_WIDTH, h = SHORTS_HEIGHT;
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.clearRect(0, 0, w, h);
  if (layout === 'camera') { camera(ctx, options.camera, 0, 0, w, h, settings); return; }
  const contentHeight = layout === 'split' ? h * settings.splitRatio : h;
  const gradient = ctx.createLinearGradient(0, 0, w, contentHeight);
  gradient.addColorStop(0, theme.surface); gradient.addColorStop(.6, settings.backgroundColor); gradient.addColorStop(1, theme.surface);
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, contentHeight);
  ctx.strokeStyle = `${settings.accent}18`; ctx.lineWidth = 2;
  for (let r = 180; r <= 720; r += 120) { ctx.beginPath(); ctx.arc(w, 0, r, 0, Math.PI * 2); ctx.stroke(); }
  const media = options.media || options.background;
  const ready = media && (media instanceof HTMLVideoElement ? media.readyState >= 2 : media.complete && media.naturalWidth > 0);
  if (media && ready) {
    const [sw, sh] = sourceSize(media);
    if (options.media && options.framing) drawMedia(ctx, media, sw, sh, w, contentHeight, options.framing);
    else drawFitted(ctx, media, sw, sh, 0, 0, w, contentHeight, options.media ? settings.mediaFit : 'cover');
    if (options.framing?.showText !== false) {
    const shade = ctx.createLinearGradient(0, 0, 0, contentHeight);
    shade.addColorStop(0, '#080e1d66'); shade.addColorStop(.3, '#080e1d33'); shade.addColorStop(1, '#080e1df5');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, w, contentHeight);
    }
  }
  ctx.textAlign = 'left';
  if (settings.showBrand) {
    ctx.fillStyle = ready ? '#d0dfff' : settings.accent; ctx.font = '700 28px Inter, sans-serif';
    ctx.fillText(settings.brand.toUpperCase(), 76, 108);
  }
  if (settings.showCounter) {
    ctx.textAlign = 'right'; ctx.fillStyle = ready ? '#e2e8f0' : theme.muted; ctx.font = '500 26px Inter, sans-serif';
    ctx.fillText(`${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, w - 76, 108);
  }
  if (options.framing?.showText !== false) {
  const family = fontFamilies[settings.font];
  const availableHeight = layout === 'split' ? contentHeight - 280 : 1080;
  let size = 86 * settings.textScale;
  let title: string[];
  do { ctx.font = `800 ${size}px ${family}`; title = wrapText(ctx, fact.headline, w - 152); size -= 2; }
  while (title.length * (size + 2) * 1.16 > availableHeight * .66 && size > 28);
  size += 2;
  const titleHeight = title.length * size * 1.16;
  let descriptionSize = 35 * settings.textScale;
  let description: string[];
  do {
    ctx.font = `400 ${descriptionSize}px ${family}`;
    description = settings.showDescription && fact.description ? wrapText(ctx, fact.description, w - 152) : [];
    descriptionSize -= 1;
  } while (description.length * (descriptionSize + 1) * 1.5 > availableHeight - titleHeight - 60 && descriptionSize > 24);
  descriptionSize += 1;
  const maxLines = Math.max(0, Math.floor((availableHeight - titleHeight - 60) / (descriptionSize * 1.5)));
  if (description.length > maxLines) {
    description = description.slice(0, maxLines);
    if (description.length) description[description.length - 1] = description[description.length - 1].slice(0, -3) + '…';
  }
  const blockHeight = titleHeight + (description.length ? 44 + description.length * descriptionSize * 1.5 : 0);
  let y = ready ? Math.max(220, contentHeight - blockHeight - 110) : (layout === 'split' ? Math.max(220, (contentHeight - blockHeight) / 2) : Math.max(420, (contentHeight - blockHeight) / 2 - 100));
  const centered = settings.textAlign === 'center';
  ctx.textAlign = centered ? 'center' : 'left';
  const textX = centered ? w / 2 : 76;
  ctx.fillStyle = settings.accent; ctx.fillRect(centered ? w / 2 - 35 : 76, y - 62, 70, 7);
  ctx.font = `800 ${size}px ${family}`; ctx.fillStyle = ready ? '#ffffff' : theme.foreground; ctx.textBaseline = 'top';
  for (const line of title) { ctx.fillText(line, textX, y); y += size * 1.16; }
  y += 36;
  ctx.font = `400 ${descriptionSize}px ${family}`; ctx.fillStyle = ready ? '#dbe4f2' : theme.muted;
  for (const line of description) { ctx.fillText(line, textX, y); y += descriptionSize * 1.5; }
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  }
  if (layout === 'split') {
    camera(ctx, options.camera, 0, contentHeight, w, h - contentHeight, settings);
    const divider = ctx.createLinearGradient(0, 0, w, 0);
    divider.addColorStop(0, settings.accent); divider.addColorStop(.5, '#d5c4ff'); divider.addColorStop(1, '#6ae1d0');
    ctx.fillStyle = divider; ctx.fillRect(0, contentHeight - 4, w, 8);
  } else {
    const pw = 292 * settings.pipSize, ph = 392 * settings.pipSize;
    const px = w - pw - 72, py = h - ph - 160;
    ctx.save(); ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 30); ctx.clip();
    camera(ctx, options.camera, px, py, pw, ph, settings); ctx.restore();
    ctx.strokeStyle = `${settings.accent}aa`; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 30); ctx.stroke();
  }
}
