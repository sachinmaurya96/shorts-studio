import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { useStageRecorder } from '@/features/shorts/hooks/useStageRecorder';
import { deleteMedia, storeMedia } from '@/lib/storage';
vi.mock('@/lib/storage', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/storage')>(), storeMedia: vi.fn(async () => 'media:saved-take'), deleteMedia: vi.fn(async () => {}) }));

class FakeRecorder {
  static isTypeSupported = () => true;
  state = 'inactive'; mimeType = 'video/webm';
  ondataavailable?: (event: { data: Blob }) => void;
  onstop?: () => void;
  start() { this.state = 'recording'; }
  pause() { this.state = 'paused'; }
  resume() { this.state = 'recording'; }
  stop() { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob(['video'], { type: this.mimeType }) }); this.onstop?.(); }
}
const stopTrack = vi.fn();
let capturedDimensions: number[][] = [];
const microphone = { getTracks: () => [{ stop: stopTrack }], getAudioTracks: () => [{ enabled: true, stop: stopTrack }] };
const stage = document.createElement('div');
const source = document.createElement('canvas');
source.dataset.recordingStage = ''; source.width = 1080; source.height = 1920;
stage.append(source);

beforeEach(() => {
  localStorage.clear(); vi.clearAllMocks();
  source.width = 1080; source.height = 1920; capturedDimensions = [];
  vi.stubGlobal('MediaRecorder', FakeRecorder);
  vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: vi.fn() } as unknown as CanvasRenderingContext2D);
  Object.defineProperty(HTMLCanvasElement.prototype, 'captureStream', { configurable: true, value: function(this: HTMLCanvasElement) { capturedDimensions.push([this.width, this.height]); return { getTracks: () => [{ stop: stopTrack }], addTrack: vi.fn() }; } });
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: vi.fn(async () => microphone) } });
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('Shorts recording lifecycle', () => {
  it('records, pauses, resumes, saves a durable take and releases its tracks', async () => {
    const { result } = renderHook(() => useStageRecorder({ current: stage }));
    await act(async () => result.current.start(true));
    expect(result.current.status).toBe('recording');
    act(() => result.current.pause()); expect(result.current.status).toBe('paused');
    act(() => result.current.resume()); expect(result.current.status).toBe('recording');
    await act(async () => result.current.stop());
    await waitFor(() => expect(result.current.status).toBe('idle'));
    expect(storeMedia).toHaveBeenCalledWith(expect.any(Blob));
    expect(result.current.recordings[0].url).toBe('media:saved-take');
    expect(JSON.parse(localStorage.getItem('couture-recordings:v1')!)).toHaveLength(1);
    expect(stopTrack).toHaveBeenCalled();
  });
  it('allows a silent recording without requesting microphone access', async () => {
    const { result } = renderHook(() => useStageRecorder({ current: stage }));
    await act(async () => result.current.start(false));
    expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled();
    expect(result.current.status).toBe('recording');
    await act(async () => result.current.stop());
  });
  it.each([[1080, 1920], [1080, 1350], [1080, 1080], [1920, 1080], [1200, 628]])('captures a %i×%i take without recreating the stream on pause/resume', async (width, height) => {
    source.width = width; source.height = height;
    const { result } = renderHook(() => useStageRecorder({ current: stage }));
    await act(async () => result.current.start(false));
    act(() => result.current.pause());
    act(() => result.current.resume());
    expect(capturedDimensions).toEqual([[width, height]]);
    await act(async () => result.current.stop());
    expect(result.current.recordings).toHaveLength(1);
  });
  it('returns to idle with a helpful message when microphone access is denied', async () => {
    vi.mocked(navigator.mediaDevices.getUserMedia).mockRejectedValue(new DOMException('Denied', 'NotAllowedError'));
    const { result } = renderHook(() => useStageRecorder({ current: stage }));
    await act(async () => result.current.start(true));
    expect(result.current.status).toBe('idle');
    expect(result.current.error).toContain('Microphone permission was denied');
    expect(result.current.recordings).toHaveLength(0);
  });
});


describe('deleting saved recordings', () => {
  const saved = [
    { id: 'keep', url: 'media:keep', name: 'keep.webm', createdAt: '2026-12-01T00:00:00Z', seconds: 3, size: 20 },
    { id: 'remove', url: 'media:remove', name: 'remove.webm', createdAt: '2026-12-01T00:00:00Z', seconds: 4, size: 30 },
  ];
  beforeEach(() => localStorage.setItem('couture-recordings:v1', JSON.stringify(saved)));

  it('deletes only the selected video and keeps the updated library after remount', async () => {
    const view = renderHook(() => useStageRecorder({ current: stage }));
    await act(async () => { expect(await view.result.current.deleteRecording('remove')).toBe(true); });
    expect(deleteMedia).toHaveBeenCalledExactlyOnceWith('media:remove');
    expect(view.result.current.recordings).toEqual([saved[0]]);
    view.unmount();
    const restored = renderHook(() => useStageRecorder({ current: stage }));
    expect(restored.result.current.recordings).toEqual([saved[0]]);
  });

  it('keeps the video if its metadata cannot be updated', async () => {
    const view = renderHook(() => useStageRecorder({ current: stage }));
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw new Error('Storage unavailable'); });
    await act(async () => { expect(await view.result.current.deleteRecording('remove')).toBe(false); });
    expect(deleteMedia).not.toHaveBeenCalled();
    expect(view.result.current.recordings).toEqual(saved);
    expect(JSON.parse(localStorage.getItem('couture-recordings:v1')!)).toEqual(saved);
  });

  it('restores the library if deleting the stored video fails', async () => {
    vi.mocked(deleteMedia).mockRejectedValueOnce(new Error('IndexedDB unavailable'));
    const view = renderHook(() => useStageRecorder({ current: stage }));
    await act(async () => { expect(await view.result.current.deleteRecording('remove')).toBe(false); });
    expect(view.result.current.recordings).toEqual(saved);
    expect(JSON.parse(localStorage.getItem('couture-recordings:v1')!)).toEqual(saved);
    expect(view.result.current.deletingRecording).toBeNull();
  });

  it('prevents deletion during an active recording', async () => {
    const view = renderHook(() => useStageRecorder({ current: stage }));
    await act(async () => view.result.current.start(false));
    await act(async () => { expect(await view.result.current.deleteRecording('remove')).toBe(false); });
    expect(deleteMedia).not.toHaveBeenCalled();
    await act(async () => view.result.current.stop());
  });
});
