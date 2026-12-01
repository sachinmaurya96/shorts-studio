import type { Fact, StudioSettings, MediaPresentation } from '../types';
import { drawFitted, drawMedia, sourceSize } from './canvas';
import { fontFamilies, videoThemes } from './themes';
import { outputFormat } from './outputFormats';

export const SHORTS_WIDTH = 1080;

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
  const format = outputFormat(settings.outputFormat);
  const w = SHORTS_WIDTH, h = format.height * SHORTS_WIDTH / format.width;
  const scale = format.width / SHORTS_WIDTH;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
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
  }
  const headerY = Math.min(108, contentHeight * .14);
  const headerSize = Math.min(28, contentHeight * .055);
  ctx.textAlign = 'left';
  if (settings.showBrand) {
    ctx.fillStyle = ready ? '#d0dfff' : settings.accent; ctx.font = `700 ${headerSize}px Inter, sans-serif`;
    ctx.fillText(settings.brand.toUpperCase(), 76, headerY);
  }
  if (settings.showCounter) {
    ctx.textAlign = 'right'; ctx.fillStyle = ready ? '#e2e8f0' : theme.muted; ctx.font = `500 ${headerSize}px Inter, sans-serif`;
    ctx.fillText(`${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, w - 76, headerY);
  }
  const pipHeight = Math.min(392, h * .3) * settings.pipSize;
  const pipWidth = pipHeight * 292 / 392;
  if (options.framing?.showText !== false) {
    const textRight = layout === 'pip' ? w - pipWidth - 112 : w - 76;
    const textWidth = textRight - 76;
    const family = fontFamilies[settings.font];
    const top = Math.min(220, contentHeight * .28);
    const bottom = Math.min(110, contentHeight * .1);
    const gap = Math.min(44, contentHeight * .045);
    const availableHeight = Math.max(60, contentHeight - top - bottom);
    let size = Math.min(86, contentHeight * .12) * settings.textScale;
    let title: string[];
    do { ctx.font = `800 ${size}px ${family}`; title = wrapText(ctx, fact.headline, textWidth); size -= 2; }
    while (title.length * (size + 2) * 1.16 > availableHeight * .66 && size > 16);
    size += 2;
    const titleHeight = title.length * size * 1.16;
    let descriptionSize = Math.min(35, contentHeight * .055) * settings.textScale;
    let description: string[];
    do {
      ctx.font = `400 ${descriptionSize}px ${family}`;
      description = settings.showDescription && fact.description ? wrapText(ctx, fact.description, textWidth) : [];
      descriptionSize -= 1;
    } while (description.length * (descriptionSize + 1) * 1.5 > availableHeight - titleHeight - gap && descriptionSize > 14);
    descriptionSize += 1;
    const maxLines = Math.max(0, Math.floor((availableHeight - titleHeight - gap) / (descriptionSize * 1.5)));
    if (description.length > maxLines) {
      description = description.slice(0, maxLines);
      if (description.length) description[description.length - 1] = description[description.length - 1].slice(0, -3) + '…';
    }
    const blockHeight = titleHeight + (description.length ? gap + description.length * descriptionSize * 1.5 : 0);
    let y = Math.max(top, ready ? contentHeight - blockHeight - bottom : (contentHeight - blockHeight) / 2);
    const centered = settings.textAlign === 'center';
    ctx.textAlign = centered ? 'center' : 'left';
    const textX = centered ? 76 + textWidth / 2 : 76;
    ctx.fillStyle = settings.accent; ctx.fillRect(centered ? textX - 35 : 76, y - Math.min(62, top * .4), 70, 7);
    ctx.font = `800 ${size}px ${family}`; ctx.fillStyle = ready ? '#ffffff' : theme.foreground; ctx.textBaseline = 'top';
    for (const line of title) { ctx.fillText(line, textX, y); y += size * 1.16; }
    y += gap;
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
    const ph = pipHeight, pw = pipWidth;
    const px = w - pw - 72, py = h - ph - Math.min(160, h * .08);
    ctx.save(); ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 30); ctx.clip();
    camera(ctx, options.camera, px, py, pw, ph, settings); ctx.restore();
    ctx.strokeStyle = `${settings.accent}aa`; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 30); ctx.stroke();
  }
}
