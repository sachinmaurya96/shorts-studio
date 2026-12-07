import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VideoPlaybackControls } from '@/features/shorts/components/VideoPlaybackControls';
import { mediaPresentation } from '@/features/shorts/lib/mediaPresentation';
import type { MediaPlayback } from '@/features/shorts/hooks/useMediaPlayback';
vi.mock('@/lib/storage', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/storage')>(), storeMedia: vi.fn(async () => 'media:saved-take') }));

class FakeNode { connect = vi.fn(); disconnect = vi.fn(); }
class FakeGain extends FakeNode { gain = { value: 1 }; }
const mixedTrack = { clone: vi.fn(() => ({ stop: vi.fn(), kind: 'audio' })), stop: vi.fn() };
let contexts: FakeContext[] = [];
class FakeContext {
  state = 'suspended'; destination = { name: 'speakers' };
  recording = { stream: { getAudioTracks: () => [mixedTrack] } };
  resume = vi.fn(async () => { this.state = 'running'; });
  createMediaElementSource = vi.fn(() => new FakeNode());
  createMediaStreamSource = vi.fn(() => new FakeNode());
  createGain = vi.fn(() => new FakeGain());
  createMediaStreamDestination = vi.fn(() => this.recording);
  constructor() { contexts.push(this); }
}
// Each test loads fresh modules so the studio-wide mix starts empty.
const load = async () => ({ ...await import('@/features/shorts/hooks/useClipSound'), ...await import('@/features/shorts/hooks/useStageRecorder') });
const video = () => { const element = document.createElement('video'); element.muted = true; return element; };

beforeEach(() => { vi.resetModules(); contexts = []; vi.clearAllMocks(); vi.stubGlobal('AudioContext', FakeContext); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('clip sound', () => {
  it('mutes or sets the clip sound per visual from the playback controls', () => {
    const onChange = vi.fn();
    const playback = { playing: true, loading: false, error: false, time: 0, duration: 10, notice: null } as unknown as MediaPlayback;
    const presentation = (volume: unknown) => mediaPresentation({ type: 'video', url: 'media:clip', presentation: { volume } as never });
    const view = render(<VideoPlaybackControls playback={playback} presentation={presentation(.5)} onChange={onChange} recordingPaused={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Mute clip sound' }));
    expect(onChange).toHaveBeenLastCalledWith({ volume: 0 });
    fireEvent.change(screen.getByLabelText('Clip sound'), { target: { value: '0.75' } });
    expect(onChange).toHaveBeenLastCalledWith({ volume: .75 });
    view.rerender(<VideoPlaybackControls playback={playback} presentation={presentation(0)} onChange={onChange} recordingPaused={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Unmute clip sound' }));
    expect(onChange).toHaveBeenLastCalledWith({ volume: 1 });
    expect([presentation(undefined).volume, presentation(4).volume, presentation('loud').volume]).toEqual([1, 1, 1]);
  });

  it('waits for a click, then plays the clip through the speakers and into the recording mix', async () => {
    const { useClipSound } = await load();
    const first = video();
    const { rerender } = renderHook(({ element, volume }) => useClipSound(element, volume), { initialProps: { element: first as HTMLVideoElement | null, volume: .4 } });
    expect(first.muted).toBe(true);
    expect(contexts).toHaveLength(0);

    act(() => { window.dispatchEvent(new Event('pointerdown')); });
    const [context] = contexts;
    expect(context.resume).toHaveBeenCalled();
    expect(first.muted).toBe(false);
    const gain = context.createGain.mock.results[0].value as FakeGain;
    expect(gain.connect).toHaveBeenCalledWith(context.destination);
    expect(gain.connect).toHaveBeenCalledWith(context.recording);
    expect(gain.gain.value).toBe(.4);

    rerender({ element: first, volume: 0 });
    expect(gain.gain.value).toBe(0);
    const second = video();
    rerender({ element: second, volume: 1 });
    expect(gain.disconnect).toHaveBeenCalled();
    expect(first.muted).toBe(true);
    expect(second.muted).toBe(false);
    // Returning to an element reuses its nodes; browsers allow wrapping an element only once.
    rerender({ element: first, volume: 1 });
    expect(context.createMediaElementSource).toHaveBeenCalledTimes(2);
  });

  it('records the microphone and clip sound as one track and leaves the mix running afterwards', async () => {
    const { useStageRecorder } = await load();
    const stopped = vi.fn();
    const microphone = { getTracks: () => [{ stop: stopped }], getAudioTracks: () => [{ enabled: true, stop: stopped }] };
    const added: unknown[] = [];
    const stage = document.createElement('div'), source = document.createElement('canvas');
    source.dataset.recordingStage = ''; stage.append(source);
    vi.stubGlobal('MediaRecorder', class {
      static isTypeSupported = () => true;
      state = 'inactive'; mimeType = 'video/webm';
      ondataavailable?: (event: { data: Blob }) => void; onstop?: () => void;
      start() { this.state = 'recording'; }
      stop() { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob(['video']) }); this.onstop?.(); }
    });
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: vi.fn() } as unknown as CanvasRenderingContext2D);
    Object.defineProperty(HTMLCanvasElement.prototype, 'captureStream', { configurable: true, value: () => ({ getTracks: () => [], addTrack: (track: unknown) => added.push(track) }) });
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: vi.fn(async () => microphone) } });

    const { result } = renderHook(() => useStageRecorder({ current: stage }));
    await act(async () => result.current.start(true));
    const [context] = contexts;
    const voice = context.createMediaStreamSource.mock.results[0].value as FakeNode;
    expect(context.createMediaStreamSource).toHaveBeenCalledWith(microphone);
    expect(voice.connect).toHaveBeenCalledWith(context.recording);
    expect(added).toEqual([mixedTrack.clone.mock.results[0].value]);
    await act(async () => result.current.stop());
    await waitFor(() => expect(result.current.status).toBe('idle'));
    expect(voice.disconnect).toHaveBeenCalled();
    expect(stopped).toHaveBeenCalled();
    expect(mixedTrack.stop).not.toHaveBeenCalled();
  });
});
