import type { MediaPresentation, StudioSettings } from '../types';
import { outputFormat } from './outputFormats';

export const SHORTS_WIDTH = 1080;
export interface Rect { x: number; y: number; width: number; height: number }
type GeometrySettings = Pick<StudioSettings, 'outputFormat' | 'pipSize'>;

/** The renderer lays out at 1080 logical pixels wide and scales to the output format. */
export function stageSize(settings: Pick<StudioSettings, 'outputFormat'>) {
  const format = outputFormat(settings.outputFormat);
  return { width: SHORTS_WIDTH, height: format.height * SHORTS_WIDTH / format.width, scale: format.width / SHORTS_WIDTH };
}

/** Bottom-right camera window shared by picture in picture and the X post layout. */
export function cameraWindow(settings: GeometrySettings): Rect {
  const { width: w, height: h } = stageSize(settings);
  const height = Math.min(392, h * .3) * settings.pipSize, width = height * 292 / 392;
  return { x: w - width - 72, y: h - height - Math.min(160, h * .08), width, height };
}

/** Fixed X post regions keep the clip steady when titles change length between facts. */
export function postRegions(settings: GeometrySettings) {
  const { width: w, height: h } = stageSize(settings);
  const gap = Math.min(36, h * .025);
  const header: Rect = { x: 72, y: Math.min(130, h * .07), width: w - 144, height: Math.min(100, h * .075) };
  const title: Rect = { x: 72, y: header.y + header.height + gap, width: w - 144, height: h * .17 };
  const mediaTop = title.y + title.height + gap;
  const media: Rect = { x: 40, y: mediaTop, width: w - 80, height: h - Math.min(130, h * .06) - mediaTop };
  return { header, title, media, camera: cameraWindow(settings), gap };
}

/** Full-screen X post: a small creator row and title over the top of the clip. */
export function postOverlayRegions(settings: Pick<StudioSettings, 'outputFormat'>) {
  const { width: w, height: h } = stageSize(settings);
  const creator: Rect = { x: 56, y: Math.min(96, h * .06), width: w - 112, height: Math.min(88, h * .1) };
  const title: Rect = { x: 56, y: creator.y + creator.height + Math.min(20, h * .02), width: w - 112, height: Math.min(220, h * .2) };
  return { creator, title };
}

function overlap(a: Rect, b: Rect) {
  const x = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
  const y = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
  return x * y;
}

type ClipFraming = Pick<MediaPresentation, 'rotation' | 'boxWidth' | 'boxHeight'>;

/**
 * Where the clip sits in the X post layout. By default it is shaped to the visual so its rounded frame hugs the picture;
 * a size chosen in the Frame panel grows from that box's centre and stays inside the clip area.
 */
export function postMediaBox(sw: number, sh: number, framing: ClipFraming, settings: GeometrySettings): Rect | null {
  const auto = shapedPostMediaBox(sw, sh, framing, settings);
  if (!auto || (framing.boxWidth === undefined && framing.boxHeight === undefined)) return auto;
  const { media } = postRegions(settings);
  const width = framing.boxWidth === undefined ? auto.width : media.width * framing.boxWidth;
  const height = framing.boxHeight === undefined ? auto.height : media.height * framing.boxHeight;
  const place = (center: number, size: number, start: number, span: number) => Math.min(start + span - size, Math.max(start, center - size / 2));
  return { width, height, x: place(auto.x + auto.width / 2, width, media.x, media.width), y: place(auto.y + auto.height / 2, height, media.y, media.height) };
}

/** The clip's current size as fractions of the clip area, for the Frame panel. */
export function postClipSize(sw: number, sh: number, framing: ClipFraming, settings: GeometrySettings) {
  const box = postMediaBox(sw, sh, framing, settings);
  if (!box) return null;
  const { media } = postRegions(settings);
  return { width: box.width / media.width, height: box.height / media.height };
}

function shapedPostMediaBox(sw: number, sh: number, framing: Pick<MediaPresentation, 'rotation'>, settings: GeometrySettings): Rect | null {
  if (!sw || !sh) return null;
  const { media, camera, gap } = postRegions(settings);
  const aspect = framing.rotation === 90 || framing.rotation === 270 ? sh / sw : sw / sh;
  const fit = (height: number) => { const width = Math.min(media.width, Math.max(0, height) * aspect); return { width, height: width / aspect }; };
  // Prefer the space above the camera window so it never covers the clip.
  const aboveHeight = camera.y - gap - media.y, above = fit(aboveHeight);
  const aboveBox = { ...above, x: media.x + (media.width - above.width) / 2, y: media.y + (aboveHeight - above.height) / 2 };
  // Taller clips can use the full height when they fit beside the camera window.
  const full = fit(media.height);
  const fullBox = { ...full, x: Math.max(media.x, Math.min(media.x + (media.width - full.width) / 2, camera.x - gap - full.width)), y: media.y + (media.height - full.height) / 2 };
  const fullArea = full.width * full.height, aboveArea = above.width * above.height;
  const besideCamera = overlap(fullBox, camera) < fullArea * .05;
  return (fullArea > aboveArea && besideCamera) || aboveArea < fullArea * .3 ? fullBox : aboveBox;
}

/** The visual's area as fractions of the stage, for preview-only pointer surfaces. */
export function mediaRegion(settings: GeometrySettings & Pick<StudioSettings, 'layout' | 'splitRatio' | 'postStyle'>, source: [number, number] | null, framing: ClipFraming): Rect {
  const box = settings.layout === 'post' && settings.postStyle === 'framed' && source ? postMediaBox(source[0], source[1], framing, settings) : null;
  if (!box) return { x: 0, y: 0, width: 1, height: settings.layout === 'split' ? settings.splitRatio : 1 };
  const { width, height } = stageSize(settings);
  return { x: box.x / width, y: box.y / height, width: box.width / width, height: box.height / height };
}
