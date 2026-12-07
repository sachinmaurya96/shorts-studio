import type { Fact, StudioSettings, MediaPresentation } from '../types';
import { drawFitted, drawMedia, sourceSize } from './canvas';
import { fontFamilies, videoThemes } from './themes';
import { cameraWindow, postMediaBox, postOverlayRegions, postRegions, stageSize, type Rect } from './layoutGeometry';
import { platformLogo } from './platformLogos';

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

function cameraFrame(ctx: CanvasRenderingContext2D, source: CameraSource, settings: StudioSettings) {
  const { x, y, width, height } = cameraWindow(settings);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, width, height, 30); ctx.clip();
  camera(ctx, source, x, y, width, height, settings); ctx.restore();
  ctx.strokeStyle = `${settings.accent}aa`; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(x, y, width, height, 30); ctx.stroke();
}

function fitLine(ctx: CanvasRenderingContext2D, text: string, width: number) {
  if (ctx.measureText(text).width <= width) return text;
  let line = text;
  while (line && ctx.measureText(`${line}…`).width > width) line = line.slice(0, -1);
  return `${line.trimEnd()}…`;
}

/** Shrink the headline, then the explanation, until both fit; overflowing lines end with an ellipsis. */
function fitText(ctx: CanvasRenderingContext2D, fact: Fact, settings: StudioSettings, width: number, height: number, base: { title: number; description: number; gap: number; titleShare: number }) {
  const family = fontFamilies[settings.font];
  const { gap } = base;
  let size = base.title * settings.textScale;
  let title: string[];
  do { ctx.font = `800 ${size}px ${family}`; title = wrapText(ctx, fact.headline, width); size -= 2; }
  while (title.length * (size + 2) * 1.16 > height * base.titleShare && size > 16);
  size += 2;
  const titleLines = Math.max(1, Math.floor(height / (size * 1.16)));
  if (title.length > titleLines) { title = title.slice(0, titleLines); title[titleLines - 1] = title[titleLines - 1].slice(0, -3) + '…'; }
  const titleHeight = title.length * size * 1.16;
  let descriptionSize = base.description * settings.textScale;
  let description: string[];
  do {
    ctx.font = `400 ${descriptionSize}px ${family}`;
    description = settings.showDescription && fact.description ? wrapText(ctx, fact.description, width) : [];
    descriptionSize -= 1;
  } while (description.length * (descriptionSize + 1) * 1.5 > height - titleHeight - gap && descriptionSize > 14);
  descriptionSize += 1;
  const maxLines = Math.max(0, Math.floor((height - titleHeight - gap) / (descriptionSize * 1.5)));
  if (description.length > maxLines) {
    description = description.slice(0, maxLines);
    if (description.length) description[description.length - 1] = description[description.length - 1].slice(0, -3) + '…';
  }
  const blockHeight = titleHeight + (description.length ? gap + description.length * descriptionSize * 1.5 : 0);
  return { family, title, size, description, descriptionSize, gap, height: blockHeight };
}

function drawText(ctx: CanvasRenderingContext2D, text: ReturnType<typeof fitText>, x: number, y: number, colors: { title: string; description: string }) {
  ctx.font = `800 ${text.size}px ${text.family}`; ctx.fillStyle = colors.title; ctx.textBaseline = 'top';
  for (const line of text.title) { ctx.fillText(line, x, y); y += text.size * 1.16; }
  y += text.gap;
  ctx.font = `400 ${text.descriptionSize}px ${text.family}`; ctx.fillStyle = colors.description;
  for (const line of text.description) { ctx.fillText(line, x, y); y += text.descriptionSize * 1.5; }
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
}

type RenderOptions = Parameters<typeof renderShorts>[1];
const logoPaths = new Map<string, Path2D>();
/** The platform's round logo badge, name and @handle in `area`. */
function drawCreator(ctx: CanvasRenderingContext2D, options: RenderOptions, area: Rect, colors: { title: string; description: string }) {
  const { settings } = options, post = options.fact.post!;
  const centered = settings.textAlign === 'center';
  const d = area.height, space = d * .24, middle = area.y + d / 2;
  const nameSize = d * .36, handleSize = d * .3;
  const textWidth = area.width - d - space;
  ctx.font = `700 ${nameSize}px Inter, sans-serif`;
  const name = fitLine(ctx, post.name, textWidth), nameWidth = ctx.measureText(name).width;
  ctx.font = `400 ${handleSize}px Inter, sans-serif`;
  const handle = fitLine(ctx, `@${post.username}`, textWidth), handleWidth = ctx.measureText(handle).width;
  const x = centered ? area.x + (area.width - d - space - Math.max(nameWidth, handleWidth)) / 2 : area.x;
  const logo = platformLogo(post);
  let path = logoPaths.get(logo.path);
  if (!path) { path = new Path2D(logo.path); logoPaths.set(logo.path, path); }
  ctx.save();
  ctx.beginPath(); ctx.arc(x + d / 2, middle, d / 2, 0, Math.PI * 2);
  ctx.fillStyle = logo.background; ctx.fill();
  // A light ring keeps the black X badge visible over dark video.
  ctx.strokeStyle = '#ffffff4d'; ctx.lineWidth = Math.max(1.5, d * .03); ctx.stroke();
  ctx.translate(x + d / 4, area.y + d / 4); ctx.scale(d / 48, d / 48);
  ctx.fillStyle = logo.foreground; ctx.fill(path);
  ctx.restore();
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 ${nameSize}px Inter, sans-serif`; ctx.fillStyle = colors.title;
  ctx.fillText(name, x + d + space, area.y + d * .47);
  ctx.font = `400 ${handleSize}px Inter, sans-serif`; ctx.fillStyle = colors.description;
  ctx.fillText(handle, x + d + space, area.y + d * .86);
}

/** The clip fills the screen; a small creator row and title sit over its top, and the presenter bottom right. */
function renderPostFull(ctx: CanvasRenderingContext2D, options: RenderOptions, w: number, h: number) {
  const { fact, settings, media } = options;
  const theme = videoThemes[settings.theme];
  const ready = media && (media instanceof HTMLVideoElement ? media.readyState >= 2 : media.complete && media.naturalWidth > 0);
  if (media && ready) {
    const [sw, sh] = sourceSize(media);
    ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, w, h);
    if (options.framing) drawMedia(ctx, media, sw, sh, w, h, options.framing);
    else drawFitted(ctx, media, sw, sh, 0, 0, w, h, settings.mediaFit);
  }
  const { creator, title } = postOverlayRegions(settings);
  // Without a creator the title moves up into the creator row.
  const area = fact.post ? title : { ...title, y: creator.y, height: title.y + title.height - creator.y };
  const text = options.framing?.showText !== false && fact.headline.trim() ? fitText(ctx, fact, settings, area.width, area.height, {
    title: Math.min(50, area.height * .3), description: Math.min(30, area.height * .16), gap: Math.min(12, area.height * .06),
    titleShare: settings.showDescription && fact.description ? .62 : 1,
  }) : null;
  const bottom = text ? area.y + text.height : fact.post ? creator.y + creator.height : 0;
  if (ready && bottom) {
    const scrim = ctx.createLinearGradient(0, 0, 0, bottom + 120);
    scrim.addColorStop(0, '#000000a6'); scrim.addColorStop(1, '#00000000');
    ctx.fillStyle = scrim; ctx.fillRect(0, 0, w, bottom + 120);
  }
  const colors = { title: ready ? '#ffffff' : theme.foreground, description: ready ? '#dbe4f2' : theme.muted };
  ctx.save();
  if (ready) { ctx.shadowColor = '#00000080'; ctx.shadowBlur = 12; }
  if (fact.post) drawCreator(ctx, options, creator, colors);
  if (text) {
    const centered = settings.textAlign === 'center';
    ctx.textAlign = centered ? 'center' : 'left';
    drawText(ctx, text, centered ? area.x + area.width / 2 : area.x, area.y, colors);
  }
  ctx.restore();
  cameraFrame(ctx, options.camera, settings);
}

/** Creator and title on top, the clip in the middle, and the presenter bottom right. */
function renderPost(ctx: CanvasRenderingContext2D, options: RenderOptions, w: number, h: number) {
  const { fact, settings } = options;
  const theme = videoThemes[settings.theme];
  const { header, title } = postRegions(settings);
  const background = options.background;
  const backdrop = !!background && background.complete && background.naturalWidth > 0;
  if (backdrop) drawFitted(ctx, background, ...sourceSize(background), 0, 0, w, h, 'cover');
  const colors = { title: backdrop ? '#ffffff' : theme.foreground, description: backdrop ? '#dbe4f2' : theme.muted };
  const centered = settings.textAlign === 'center';
  // Social post layouts credit the creator only: no series name or fact numbering.
  if (fact.post) drawCreator(ctx, options, header, colors);
  if (options.framing?.showText !== false) {
    const text = fitText(ctx, fact, settings, title.width, title.height, {
      title: Math.min(72, title.height * .3), description: Math.min(34, title.height * .13), gap: Math.min(24, title.height * .08),
      titleShare: settings.showDescription && fact.description ? .66 : 1,
    });
    ctx.textAlign = centered ? 'center' : 'left';
    drawText(ctx, text, centered ? w / 2 : title.x, title.y + (title.height - text.height) / 2, colors);
  }
  const media = options.media;
  const ready = media && (media instanceof HTMLVideoElement ? media.readyState >= 2 : media.complete && media.naturalWidth > 0);
  const [sw, sh] = media && ready ? sourceSize(media) : [0, 0];
  const box = media && postMediaBox(sw, sh, options.framing || { rotation: 0 }, settings);
  if (media && box) {
    const radius = Math.min(28, box.width * .05, box.height * .05);
    ctx.save(); ctx.beginPath(); ctx.roundRect(box.x, box.y, box.width, box.height, radius); ctx.clip();
    ctx.fillStyle = '#000000'; ctx.fillRect(box.x, box.y, box.width, box.height);
    ctx.translate(box.x, box.y);
    if (options.framing) drawMedia(ctx, media, sw, sh, box.width, box.height, options.framing);
    else drawFitted(ctx, media, sw, sh, 0, 0, box.width, box.height, 'contain');
    ctx.restore();
    ctx.strokeStyle = '#ffffff22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(box.x, box.y, box.width, box.height, radius); ctx.stroke();
  }
  cameraFrame(ctx, options.camera, settings);
}

export function renderShorts(ctx: CanvasRenderingContext2D, options: {
  fact: Fact; settings: StudioSettings; camera: CameraSource;
  media: HTMLImageElement | HTMLVideoElement | null; background: HTMLImageElement | null;
  index: number; total: number; framing?: MediaPresentation;
}) {
  const { fact, settings, index, total } = options;
  const { layout } = settings;
  const theme = videoThemes[settings.theme];
  const { width: w, height: h, scale } = stageSize(settings);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  // Browsers default to fast, soft scaling; clips are usually resized to fit the stage.
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.clearRect(0, 0, w, h);
  if (layout === 'camera') { camera(ctx, options.camera, 0, 0, w, h, settings); return; }
  const contentHeight = layout === 'split' ? h * settings.splitRatio : h;
  const gradient = ctx.createLinearGradient(0, 0, w, contentHeight);
  gradient.addColorStop(0, theme.surface); gradient.addColorStop(.6, settings.backgroundColor); gradient.addColorStop(1, theme.surface);
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, contentHeight);
  ctx.strokeStyle = `${settings.accent}18`; ctx.lineWidth = 2;
  for (let r = 180; r <= 720; r += 120) { ctx.beginPath(); ctx.arc(w, 0, r, 0, Math.PI * 2); ctx.stroke(); }
  if (layout === 'post') { if (settings.postStyle === 'framed') renderPost(ctx, options, w, h); else renderPostFull(ctx, options, w, h); return; }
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
  if (options.framing?.showText !== false) {
    const textRight = layout === 'pip' ? w - cameraWindow(settings).width - 112 : w - 76;
    const textWidth = textRight - 76;
    const top = Math.min(220, contentHeight * .28);
    const bottom = Math.min(110, contentHeight * .1);
    const availableHeight = Math.max(60, contentHeight - top - bottom);
    const text = fitText(ctx, fact, settings, textWidth, availableHeight, {
      title: Math.min(86, contentHeight * .12), description: Math.min(35, contentHeight * .055), gap: Math.min(44, contentHeight * .045), titleShare: .66,
    });
    const y = Math.max(top, ready ? contentHeight - text.height - bottom : (contentHeight - text.height) / 2);
    const centered = settings.textAlign === 'center';
    ctx.textAlign = centered ? 'center' : 'left';
    const textX = centered ? 76 + textWidth / 2 : 76;
    ctx.fillStyle = settings.accent; ctx.fillRect(centered ? textX - 35 : 76, y - Math.min(62, top * .4), 70, 7);
    drawText(ctx, text, textX, y, { title: ready ? '#ffffff' : theme.foreground, description: ready ? '#dbe4f2' : theme.muted });
  }
  if (layout === 'split') {
    camera(ctx, options.camera, 0, contentHeight, w, h - contentHeight, settings);
    const divider = ctx.createLinearGradient(0, 0, w, 0);
    divider.addColorStop(0, settings.accent); divider.addColorStop(.5, '#d5c4ff'); divider.addColorStop(1, '#6ae1d0');
    ctx.fillStyle = divider; ctx.fillRect(0, contentHeight - 4, w, 8);
  } else cameraFrame(ctx, options.camera, settings);
}
