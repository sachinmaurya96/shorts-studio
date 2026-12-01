import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useStudioSettings } from '@/features/shorts/hooks/useStudioSettings';
import { outputFormat, outputFormats } from '@/features/shorts/lib/outputFormats';
import { renderShorts } from '@/features/shorts/lib/renderShorts';
import { defaultSettings } from '@/features/shorts/lib/themes';
import type { Fact, OutputFormat } from '@/features/shorts/types';

beforeEach(() => localStorage.clear());

describe('post output formats', () => {
  it('preserves old preferences and defaults old or invalid formats to vertical', () => {
    localStorage.setItem('couture-shorts:v1', JSON.stringify({ brand: 'My series', outputFormat: 'unknown' }));
    const { result } = renderHook(useStudioSettings);
    expect(result.current.settings.outputFormat).toBe('vertical');
    expect(result.current.settings.brand).toBe('My series');
    expect(outputFormat(undefined)).toEqual(outputFormats.vertical);
    expect(outputFormat('toString')).toEqual(outputFormats.vertical);
  });

  it('restores a saved post format', () => {
    localStorage.setItem('couture-shorts:v1', JSON.stringify({ outputFormat: 'portrait' }));
    const { result } = renderHook(useStudioSettings);
    expect(result.current.settings.outputFormat).toBe('portrait');
  });

  it.each(Object.keys(outputFormats) as OutputFormat[])('renders %s without painting a shade over the media', formatId => {
    const fills: { afterImage: boolean; x: number; y: number; width: number; height: number }[] = [];
    const textBounds: { y: number; height: number }[] = [];
    let afterImage = false;
    const ctx = new Proxy({ font: '',
      createLinearGradient: () => ({ addColorStop: vi.fn() }),
      measureText: (text: string) => ({ width: text.length * (parseFloat(ctx.font.match(/[\d.]+px/)?.[0] || '30') * .6) }),
      drawImage: () => { afterImage = true; },
      fillRect: (x: number, y: number, width: number, height: number) => fills.push({ afterImage, x, y, width, height }),
      fillText: (_text: string, _x: number, y: number) => textBounds.push({ y, height: parseFloat(ctx.font.match(/[\d.]+px/)?.[0] || '30') }),
    }, { get: (target, key) => key in target ? target[key as keyof typeof target] : vi.fn() }) as unknown as CanvasRenderingContext2D;
    const media = new Image();
    Object.defineProperties(media, { complete: { value: true }, naturalWidth: { value: 1080 }, naturalHeight: { value: 1350 } });
    const fact = { headline: 'Clear images, ready to share', description: 'This explanation should fit within the content.', media: { items: [] } } as unknown as Fact;
    renderShorts(ctx, { fact, settings: { ...defaultSettings, outputFormat: formatId, splitRatio: .35 }, media, camera: null, background: null, index: 0, total: 1 });
    const format = outputFormats[formatId];
    const logicalContentHeight = format.height * 1080 / format.width * .35;
    expect(afterImage).toBe(true);
    expect(fills.filter(fill => fill.afterImage && fill.x === 0 && fill.y === 0 && fill.width === 1080 && fill.height === logicalContentHeight)).toHaveLength(0);
    // Headline and explanation must stay above the camera region even in wide formats.
    for (const text of textBounds.slice(0, -1)) {
      expect(text.y).toBeGreaterThanOrEqual(0);
      expect(text.y + text.height).toBeLessThanOrEqual(logicalContentHeight);
    }
  });
});
