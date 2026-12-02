import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFactTransition, FACT_FADE_MS } from '@/features/shorts/lib/factTransition';
import { renderShorts } from '@/features/shorts/lib/renderShorts';
import { defaultSettings } from '@/features/shorts/lib/themes';
import { outputFormats } from '@/features/shorts/lib/outputFormats';
import type { Fact, OutputFormat } from '@/features/shorts/types';

vi.mock('@/features/shorts/lib/renderShorts', () => ({ renderShorts: vi.fn() }));
const fact = (id: string): Fact => ({ id, headline: id, description: '', notes: '', source: '', createdAt: '', media: { items: [] } });
const options = (id: string) => ({ fact: fact(id), settings: defaultSettings, media: null, camera: null, background: null, index: 0, total: 3 });

function stage(width = 1080, height = 1920) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const blends: number[] = [];
  const ctx = {
    canvas, globalAlpha: 1, save: vi.fn(), restore: vi.fn(() => { ctx.globalAlpha = 1; }),
    setTransform: vi.fn(), drawImage: vi.fn(() => blends.push(ctx.globalAlpha)),
  } as unknown as CanvasRenderingContext2D;
  return { ctx, blends, canvas, transition: createFactTransition(ctx) };
}
const snapshot = { drawImage: vi.fn() };
beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(snapshot as unknown as CanvasRenderingContext2D);
});
afterEach(() => vi.restoreAllMocks());

describe('fact transitions in the recorded canvas', () => {
  it.each(Object.entries(outputFormats))('crossfades %s over 300 ms', (id, format) => {
    const { transition, blends, ctx, canvas } = stage(format.width, format.height);
    const a = { ...options('a'), settings: { ...defaultSettings, outputFormat: id as OutputFormat } };
    const b = { ...a, fact: fact('b') };
    transition.draw(a, 0);
    expect(blends).toEqual([]);
    transition.draw(b, 100);
    transition.draw(b, 100 + FACT_FADE_MS / 2);
    transition.draw(b, 100 + FACT_FADE_MS);
    expect(blends).toEqual([1, .5]);
    expect(snapshot.drawImage).toHaveBeenCalledExactlyOnceWith(canvas, 0, 0);
    expect(ctx.setTransform).toHaveBeenCalledWith(1, 0, 0, 1, 0, 0);
    expect(ctx.globalAlpha).toBe(1);
    expect(renderShorts).toHaveBeenLastCalledWith(ctx, b);
  });

  it('does not fade on initial load, edits, layout changes, or reordering the same fact', () => {
    const { transition, blends } = stage();
    transition.draw(options('a'), 0);
    transition.draw({ ...options('a'), index: 2, settings: { ...defaultSettings, layout: 'pip' } }, 100);
    expect(blends).toEqual([]);
    expect(snapshot.drawImage).not.toHaveBeenCalled();
  });

  it('starts a rapid navigation from the visible blend', () => {
    const { transition, blends, canvas } = stage();
    transition.draw(options('a'), 0);
    transition.draw(options('b'), 100);
    transition.draw(options('b'), 250);
    transition.draw(options('c'), 260);
    transition.draw(options('c'), 410);
    expect(blends).toEqual([1, .5, 1, .5]);
    expect(snapshot.drawImage).toHaveBeenNthCalledWith(2, canvas, 0, 0);
    transition.draw(options('c'), 560);
    expect(blends).toHaveLength(4);
  });

  it('waits for the next image to load before starting the fade', () => {
    const { transition, blends } = stage();
    const media = new Image();
    Object.defineProperties(media, { complete: { value: false, configurable: true }, naturalWidth: { value: 100 } });
    const b = { ...options('b'), fact: { ...fact('b'), media: { items: [{ type: 'image' as const, url: 'media:b' }] } }, media };
    transition.draw(options('a'), 0);
    transition.draw(b, 100);
    transition.draw(b, 500);
    expect(renderShorts).toHaveBeenCalledTimes(1);
    Object.defineProperty(media, 'complete', { value: true });
    transition.draw(b, 600);
    transition.draw(b, 750);
    expect(blends).toEqual([1, .5]);
  });

  it('does not get stuck if the next visual fails to load', () => {
    const { transition, blends } = stage();
    const b = { ...options('b'), fact: { ...fact('b'), media: { items: [{ type: 'video' as const, url: 'media:b' }] } } };
    transition.draw(options('a'), 0);
    transition.draw(b, 100);
    transition.draw(b, 1100);
    transition.draw(b, 1400);
    expect(blends).toEqual([1]);
    expect(renderShorts).toHaveBeenCalledTimes(3);
  });

  it('cancels a transition when the output dimensions change', () => {
    const { transition, blends, canvas } = stage();
    transition.draw(options('a'), 0);
    transition.draw(options('b'), 100);
    canvas.height = 1080;
    transition.draw(options('b'), 150);
    expect(blends).toEqual([1]);
    expect(renderShorts).toHaveBeenCalledTimes(3);
    transition.dispose();
  });
});
