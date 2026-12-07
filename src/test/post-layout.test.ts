import { fireEvent, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cameraWindow, mediaRegion, postClipSize, postMediaBox, postOverlayRegions, postRegions, stageSize, type Rect } from '@/features/shorts/lib/layoutGeometry';
import { renderShorts } from '@/features/shorts/lib/renderShorts';
import { outputFormats } from '@/features/shorts/lib/outputFormats';
import { mediaPresentation } from '@/features/shorts/lib/mediaPresentation';
import { defaultSettings } from '@/features/shorts/lib/themes';
import { platformLogo } from '@/features/shorts/lib/platformLogos';
import { useStudioSettings } from '@/features/shorts/hooks/useStudioSettings';
import { useStudioHotkeys } from '@/features/shorts/hooks/useStudioHotkeys';
import type { Fact, OutputFormat, StudioSettings } from '@/features/shorts/types';

beforeEach(() => localStorage.clear());
// jsdom has no Path2D; the stub keeps the logo path so tests can tell which badge was drawn.
vi.stubGlobal('Path2D', class { constructor(readonly d: string) {} });
const settings = (patch: Partial<StudioSettings> = {}) => ({ ...defaultSettings, layout: 'post' as const, postStyle: 'framed' as const, ...patch });
const overlapArea = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
const inside = (box: Rect, area: Rect) => box.x >= area.x - .01 && box.y >= area.y - .01 && box.x + box.width <= area.x + area.width + .01 && box.y + box.height <= area.y + area.height + .01;
const fact = { id: 'x', headline: 'He walked in carrying a sink', description: '', media: { items: [{ type: 'image', url: 'media:clip' }] },
  post: { url: 'https://x.com/elonmusk/status/1', name: 'Elon Musk', username: 'elonmusk' } } as unknown as Fact;

describe('X post layout geometry', () => {
  it('places a landscape clip between the title and the camera window', () => {
    const box = postMediaBox(1920, 1080, { rotation: 0 }, settings())!;
    const { title, camera } = postRegions(settings());
    expect(box.width / box.height).toBeCloseTo(16 / 9);
    expect(box.y).toBeGreaterThan(title.y + title.height);
    expect(box.y + box.height).toBeLessThan(camera.y);
  });

  it('lets a vertical clip use the full height beside the camera window', () => {
    const box = postMediaBox(1080, 1920, { rotation: 0 }, settings())!;
    const { media, camera } = postRegions(settings());
    expect(box.height).toBeCloseTo(media.height);
    expect(overlapArea(box, camera)).toBe(0);
  });

  it('swaps the clip shape for quarter-turn rotations', () => {
    const box = postMediaBox(1920, 1080, { rotation: 90 }, settings())!;
    expect(box.width / box.height).toBeCloseTo(9 / 16);
    expect(postMediaBox(0, 0, { rotation: 0 }, settings())).toBeNull();
  });

  it.each(Object.keys(outputFormats) as OutputFormat[])('keeps every clip shape inside the %s stage', outputFormat => {
    for (const pipSize of [.7, 1, 1.4]) {
      const layout = settings({ outputFormat, pipSize });
      const { header, title, media } = postRegions(layout);
      const stage = { x: 0, y: 0, ...stageSize(layout) };
      for (const region of [header, title, media, cameraWindow(layout)]) expect(inside(region, stage)).toBe(true);
      expect(header.y + header.height).toBeLessThanOrEqual(title.y);
      expect(title.y + title.height).toBeLessThanOrEqual(media.y);
      for (const [sw, sh] of [[1920, 1080], [1080, 1920], [1080, 1080], [1080, 1350], [3000, 1000]]) {
        const box = postMediaBox(sw, sh, { rotation: 0 }, layout)!;
        expect(box.width).toBeGreaterThan(0);
        expect(inside(box, media)).toBe(true);
        expect(box.width / box.height).toBeCloseTo(sw / sh);
        for (const [boxWidth, boxHeight] of [[.2, 1], [1, .2], [1, 1], [.55, undefined], [undefined, .9]]) {
          expect(inside(postMediaBox(sw, sh, { rotation: 0, boxWidth, boxHeight }, layout)!, media)).toBe(true);
        }
      }
    }
  });

  it('aligns the drag surface with the clip in each layout', () => {
    expect(mediaRegion(settings({ layout: 'split', splitRatio: .4 }), [1920, 1080], { rotation: 0 })).toEqual({ x: 0, y: 0, width: 1, height: .4 });
    expect(mediaRegion(settings({ layout: 'pip' }), [1920, 1080], { rotation: 0 })).toEqual({ x: 0, y: 0, width: 1, height: 1 });
    for (const framing of [{ rotation: 0 as const }, { rotation: 0 as const, boxWidth: .5, boxHeight: .9 }]) {
      const box = postMediaBox(1920, 1080, framing, settings())!;
      expect(mediaRegion(settings(), [1920, 1080], framing)).toEqual({ x: box.x / 1080, y: box.y / 1920, width: box.width / 1080, height: box.height / 1920 });
    }
  });

  it('sizes the clip from the Frame panel, growing from where it sits', () => {
    const layout = settings();
    const { media } = postRegions(layout);
    const auto = postMediaBox(1920, 1080, { rotation: 0 }, layout)!;
    const custom = postMediaBox(1920, 1080, { rotation: 0, boxWidth: .6, boxHeight: .5 }, layout)!;
    expect(custom.width).toBeCloseTo(media.width * .6);
    expect(custom.height).toBeCloseTo(media.height * .5);
    expect(custom.x + custom.width / 2).toBeCloseTo(auto.x + auto.width / 2);
    expect(custom.y + custom.height / 2).toBeCloseTo(auto.y + auto.height / 2);
    // Only the height was chosen: the width keeps the visual's shape, and the frame stays below the title.
    expect(postMediaBox(1920, 1080, { rotation: 0, boxHeight: 1 }, layout)).toEqual({ x: auto.x, width: auto.width, y: media.y, height: media.height });
    expect(postClipSize(1920, 1080, { rotation: 0, boxHeight: .5 }, layout)).toEqual({ width: auto.width / media.width, height: .5 });
    expect(postClipSize(0, 0, { rotation: 0 }, layout)).toBeNull();
  });

  it('keeps saved clip sizes within the clip area', () => {
    const size = (presentation: Record<string, unknown>) => mediaPresentation({ type: 'video', url: 'media:a', presentation });
    expect(size({ boxWidth: 3, boxHeight: .05 })).toMatchObject({ boxWidth: 1, boxHeight: .1 });
    expect(size({ boxWidth: 'wide', boxHeight: Number.NaN })).toMatchObject({ boxWidth: undefined, boxHeight: undefined });
    expect(size({})).toMatchObject({ boxWidth: undefined, boxHeight: undefined });
  });
});

describe('X post rendering', () => {
  function recordingContext() {
    const texts: { text: string; y: number; size: number }[] = [];
    const rounded: Rect[] = [], translations: [number, number][] = [], logos: string[] = [];
    let images = 0;
    const ctx = new Proxy({ font: '',
      createLinearGradient: () => ({ addColorStop: vi.fn() }),
      measureText: (text: string) => ({ width: text.length * (parseFloat(ctx.font.match(/[\d.]+px/)?.[0] || '30') * .6) }),
      drawImage: () => { images += 1; },
      roundRect: (x: number, y: number, width: number, height: number) => rounded.push({ x, y, width, height }),
      translate: (x: number, y: number) => translations.push([x, y]),
      fill: (path?: { d: string }) => { if (path) logos.push(path.d); },
      fillText: (text: string, _x: number, y: number) => texts.push({ text, y, size: parseFloat(ctx.font.match(/[\d.]+px/)?.[0] || '30') }),
    }, { get: (target, key) => key in target ? target[key as keyof typeof target] : vi.fn() }) as unknown as CanvasRenderingContext2D;
    return { ctx, texts, rounded, translations, logos, images: () => images };
  }
  const clip = () => {
    const media = new Image();
    Object.defineProperties(media, { complete: { value: true }, naturalWidth: { value: 1920 }, naturalHeight: { value: 1080 } });
    return media;
  };

  it.each(Object.keys(outputFormats) as OutputFormat[])('draws creator, title, clip and camera in the %s format', outputFormat => {
    const layout = settings({ outputFormat, showCounter: false });
    const { ctx, texts, rounded, translations, logos, images } = recordingContext();
    renderShorts(ctx, { fact, settings: layout, media: clip(), camera: null, background: null, index: 0, total: 1, framing: mediaPresentation(fact.media.items[0]) });
    const { header, title } = postRegions(layout);
    const box = postMediaBox(1920, 1080, { rotation: 0 }, layout)!;
    expect(texts.map(text => text.text)).toEqual(expect.arrayContaining(['Elon Musk', '@elonmusk']));
    expect(logos).toEqual([platformLogo({}).path]);
    for (const text of texts.filter(text => ['Elon Musk', '@elonmusk'].includes(text.text))) {
      expect(text.y).toBeGreaterThan(header.y);
      expect(text.y).toBeLessThanOrEqual(header.y + header.height);
    }
    const headline = texts.filter(text => fact.headline.includes(text.text.replace('…', '')) && text.text.length > 2 && !['Elon Musk', '@elonmusk'].includes(text.text));
    expect(headline.length).toBeGreaterThan(0);
    for (const line of headline) {
      expect(line.y).toBeGreaterThanOrEqual(title.y - .01);
      expect(line.y + line.size).toBeLessThanOrEqual(title.y + title.height + .01);
    }
    expect(translations).toContainEqual([box.x, box.y]);
    expect(rounded).toContainEqual(expect.objectContaining({ x: box.x, y: box.y, width: box.width, height: box.height }));
    expect(rounded).toContainEqual(cameraWindow(layout));
    expect(images()).toBeGreaterThan(0);
  });

  it('draws the clip at the size chosen in the Frame panel', () => {
    const layout = settings();
    const framing = { ...mediaPresentation(fact.media.items[0]), fit: 'cover' as const, boxWidth: .5, boxHeight: .8 };
    const { ctx, rounded, translations } = recordingContext();
    renderShorts(ctx, { fact, settings: layout, media: clip(), camera: null, background: null, index: 0, total: 1, framing });
    const box = postMediaBox(1920, 1080, framing, layout)!;
    expect(box.height).toBeCloseTo(postRegions(layout).media.height * .8);
    expect(rounded).toContainEqual(expect.objectContaining(box));
    expect(translations).toContainEqual([box.x, box.y]);
  });

  it('leaves out the series name and numbering', () => {
    const plain = recordingContext();
    renderShorts(plain.ctx, { fact: { ...fact, post: undefined }, settings: settings({ brand: 'The Fact File', showBrand: true, showCounter: true }), media: null, camera: null, background: null, index: 0, total: 2 });
    expect(plain.texts.map(text => text.text)).not.toContain('THE FACT FILE');
    expect(plain.texts.map(text => text.text)).not.toContain('01 / 02');
    expect(plain.logos).toEqual([]);
  });

  it.each(['framed', 'full'] as const)('draws the platform logo instead of a profile picture in the %s style', postStyle => {
    for (const [post, logo] of [[fact.post!, platformLogo({}).path], [{ ...fact.post!, platform: 'bluesky' as const, username: 'alice.bsky.social', avatar: 'media:old-avatar' }, platformLogo({ platform: 'bluesky' }).path]] as const) {
      const drawn = recordingContext();
      renderShorts(drawn.ctx, { fact: { ...fact, post }, settings: settings({ postStyle }), media: null, camera: null, background: null, index: 0, total: 1 });
      expect(drawn.logos).toEqual([logo]);
      expect(drawn.images()).toBe(0);
      expect(drawn.texts.map(text => text.text)).toEqual(expect.arrayContaining([post.name, `@${post.username}`]));
    }
    expect(platformLogo({ platform: 'bluesky' }).path).not.toBe(platformLogo({}).path);
  });
});

describe('full-screen X post', () => {
  const full = (patch: Partial<StudioSettings> = {}) => settings({ postStyle: 'full', showBrand: true, showCounter: true, ...patch });
  function draw(layout: StudioSettings, subject = fact) {
    const recorder = { texts: [] as { text: string; y: number; size: number }[], rounded: [] as Rect[], images: [] as number[][] };
    const ctx = new Proxy({ font: '',
      createLinearGradient: () => ({ addColorStop: vi.fn() }),
      measureText: (text: string) => ({ width: text.length * parseFloat(ctx.font.match(/[\d.]+px/)?.[0] || '30') * .6 }),
      drawImage: (...args: number[]) => recorder.images.push(args.slice(1)),
      roundRect: (x: number, y: number, width: number, height: number) => recorder.rounded.push({ x, y, width, height }),
      fillText: (text: string, _x: number, y: number) => recorder.texts.push({ text, y, size: parseFloat(ctx.font.match(/[\d.]+px/)?.[0] || '30') }),
    }, { get: (target, key) => key in target ? target[key as keyof typeof target] : vi.fn() }) as unknown as CanvasRenderingContext2D;
    const media = new Image();
    Object.defineProperties(media, { complete: { value: true }, naturalWidth: { value: 1080 }, naturalHeight: { value: 1920 } });
    renderShorts(ctx, { fact: subject, settings: layout, media, camera: null, background: null, index: 0, total: 3, framing: { ...mediaPresentation(subject.media.items[0]), fit: 'cover' } });
    return recorder;
  }

  it.each(Object.keys(outputFormats) as OutputFormat[])('fills the %s screen with the clip under a small creator row and title, without series name or numbering', outputFormat => {
    const layout = full({ outputFormat });
    const { texts, rounded, images } = draw(layout);
    const { width, height } = stageSize(layout);
    const { creator, title } = postOverlayRegions(layout);
    // drawMedia draws centred on the stage; a filled clip covers all of it.
    const [, , drawnWidth, drawnHeight] = images[0];
    expect(drawnWidth).toBeGreaterThanOrEqual(width - .01);
    expect(drawnHeight).toBeGreaterThanOrEqual(height - .01);
    const words = texts.map(text => text.text);
    expect(words).toEqual(expect.arrayContaining(['Elon Musk', '@elonmusk']));
    expect(words).not.toContain('THE FACT FILE');
    expect(words.some(word => /\d+ \/ \d+/.test(word))).toBe(false);
    for (const text of texts.filter(text => ['Elon Musk', '@elonmusk'].includes(text.text))) expect(text.y).toBeLessThanOrEqual(creator.y + creator.height);
    const headline = texts.filter(text => !['Elon Musk', '@elonmusk'].includes(text.text));
    expect(headline.length).toBeGreaterThan(0);
    for (const line of headline) {
      expect(line.size).toBeLessThanOrEqual(50);
      expect(line.y + line.size).toBeLessThanOrEqual(title.y + title.height + .01);
      expect(line.y + line.size).toBeLessThan(cameraWindow(layout).y);
    }
    expect(rounded).toEqual([cameraWindow(layout), cameraWindow(layout)]);
  });

  it('moves the title up when the fact has no creator, and covers the whole stage for dragging', () => {
    const layout = full();
    const { texts } = draw(layout, { ...fact, post: undefined });
    expect(Math.min(...texts.map(text => text.y))).toBeCloseTo(postOverlayRegions(layout).creator.y);
    expect(texts.map(text => text.text)).not.toContain('THE FACT FILE');
    expect(mediaRegion(layout, [1920, 1080], { rotation: 0, boxWidth: .5 })).toEqual({ x: 0, y: 0, width: 1, height: 1 });
  });

  it('is the default clip style and falls back to it for unknown saved values', () => {
    expect(renderHook(useStudioSettings).result.current.settings.postStyle).toBe('full');
    localStorage.setItem('couture-shorts:v1', JSON.stringify({ layout: 'post', postStyle: 'framed' }));
    expect(renderHook(useStudioSettings).result.current.settings.postStyle).toBe('framed');
    localStorage.setItem('couture-shorts:v1', JSON.stringify({ layout: 'post', postStyle: 'giant' }));
    expect(renderHook(useStudioSettings).result.current.settings.postStyle).toBe('full');
  });
});

describe('X post layout preference', () => {
  it('restores the saved layout and switches to it with the 4 key', () => {
    localStorage.setItem('couture-shorts:v1', JSON.stringify({ layout: 'post' }));
    expect(renderHook(useStudioSettings).result.current.settings.layout).toBe('post');
    const onLayout = vi.fn();
    const noop = () => {};
    renderHook(() => useStudioHotkeys({ onLayout, onPrevious: noop, onNext: noop, onPreviousMedia: noop, onNextMedia: noop, onRecord: noop, onPause: noop, onFullscreen: noop }));
    fireEvent.keyDown(document.body, { key: '4' });
    expect(onLayout).toHaveBeenCalledWith('post');
  });
});
