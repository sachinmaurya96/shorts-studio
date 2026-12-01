import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useMediaPlayback } from '@/features/shorts/hooks/useMediaPlayback';
import { mediaPresentation } from '@/features/shorts/lib/mediaPresentation';
import type { FactMedia } from '@/features/shorts/types';

vi.mock('@/hooks/useMediaUrl', () => ({ useMediaUrl: (url?: string) => ({ url: url || '', error: false }) }));
const asset: FactMedia = { type: 'video', url: 'data:video/webm;base64,clip' };
const presentation = mediaPresentation(asset);
beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function () { this.dispatchEvent(new Event('play')); return Promise.resolve(); });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function () { this.dispatchEvent(new Event('pause')); });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('fact clip controls', () => {
  it('lets a manually paused clip stay paused through recorder pause/resume', async () => {
    const hook = renderHook(({ paused }) => useMediaPlayback(asset, 'fact-a:0', paused, presentation), { initialProps: { paused: false } });
    await waitFor(() => expect(hook.result.current.playing).toBe(true));
    act(() => hook.result.current.pause());
    const play = vi.mocked(HTMLMediaElement.prototype.play); play.mockClear();
    hook.rerender({ paused: true }); hook.rerender({ paused: false });
    expect(hook.result.current.playing).toBe(false);
    expect(play).not.toHaveBeenCalled();
    act(() => hook.result.current.play());
    expect(hook.result.current.playing).toBe(true);
  });
  it('resumes a playing clip after the recorder resumes', async () => {
    const hook = renderHook(({ paused }) => useMediaPlayback(asset, 'fact-a:0', paused, presentation), { initialProps: { paused: false } });
    await waitFor(() => expect(hook.result.current.playing).toBe(true));
    hook.rerender({ paused: true }); expect(hook.result.current.playing).toBe(false);
    hook.rerender({ paused: false }); expect(hook.result.current.playing).toBe(true);
  });
  it('updates framing and playback speed without resetting the active video', async () => {
    const hook = renderHook(({ config }) => useMediaPlayback(asset, 'fact-a:0', false, config), { initialProps: { config: presentation } });
    await waitFor(() => expect(hook.result.current.element).toBeInstanceOf(HTMLVideoElement));
    const video = hook.result.current.element as HTMLVideoElement;
    video.currentTime = 12;
    hook.rerender({ config: { ...presentation, zoom: 2, playbackRate: .5, loop: false } });
    expect(hook.result.current.element).toBe(video);
    expect(video.currentTime).toBe(12);
    expect(video.playbackRate).toBe(.5);
    expect(video.loop).toBe(false);
  });
  it('clamps seeking and pauses the clip when making a fine time adjustment', async () => {
    const { result } = renderHook(() => useMediaPlayback(asset, 'fact-a:0', false, presentation));
    await waitFor(() => expect(result.current.element).toBeInstanceOf(HTMLVideoElement));
    const video = result.current.element as HTMLVideoElement;
    Object.defineProperties(video, { readyState: { value: 4 }, duration: { value: 20 } });
    act(() => result.current.seek(99)); expect(video.currentTime).toBe(20);
    act(() => result.current.seek(-5)); expect(video.currentTime).toBe(0);
    act(() => result.current.step(1));
    expect(video.currentTime).toBeCloseTo(1 / 30);
    expect(result.current.playing).toBe(false);
  });
});
