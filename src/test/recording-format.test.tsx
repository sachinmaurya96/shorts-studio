import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { useStageRecorder } from '@/features/shorts/hooks/useStageRecorder';
import { useStudioSettings } from '@/features/shorts/hooks/useStudioSettings';
import { pickRecordingType, recordingType } from '@/features/shorts/lib/recordingFormats';

vi.mock('@/lib/storage', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/storage')>(), storeMedia: vi.fn(async () => 'media:take') }));
vi.mock('sonner', () => ({ toast: { info: vi.fn(), success: vi.fn(), error: vi.fn() } }));

const MP4 = 'video/mp4;codecs=avc1.640028,mp4a.40.2', VP9 = 'video/webm;codecs=vp9,opus';
let supported: string[] = [];
let created: { mimeType?: string; videoBitsPerSecond?: number; audioBitsPerSecond?: number }[] = [];
class FakeRecorder {
  static isTypeSupported = (type: string) => supported.includes(type);
  state = 'inactive'; mimeType: string;
  ondataavailable?: (event: { data: Blob }) => void; onstop?: () => void;
  constructor(_stream: MediaStream, options: (typeof created)[number]) { created.push(options); this.mimeType = options.mimeType || ''; }
  start() { this.state = 'recording'; }
  stop() { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob(['take'], { type: this.mimeType }) }); this.onstop?.(); }
}
const stage = document.createElement('div'), source = document.createElement('canvas');
source.dataset.recordingStage = ''; stage.append(source);

beforeEach(() => {
  localStorage.clear(); vi.clearAllMocks(); created = [];
  vi.stubGlobal('MediaRecorder', FakeRecorder);
  vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: vi.fn() } as unknown as CanvasRenderingContext2D);
  Object.defineProperty(HTMLCanvasElement.prototype, 'captureStream', { configurable: true, value: () => ({ getTracks: () => [], addTrack: vi.fn() }) });
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: vi.fn(async () => ({ getTracks: () => [], getAudioTracks: () => [] })) } });
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

async function record(microphone: boolean, encoding: Parameters<ReturnType<typeof useStageRecorder>['start']>[1]) {
  const { result } = renderHook(() => useStageRecorder({ current: stage }));
  await act(async () => result.current.start(microphone, encoding));
  await act(async () => result.current.stop());
  await waitFor(() => expect(result.current.status).toBe('idle'));
  return result.current.recordings[0];
}

describe('recording file type and quality', () => {
  it('records H.264 MP4 at the chosen bitrate when the browser can', async () => {
    supported = [MP4, VP9];
    const take = await record(true, { format: 'mp4', quality: 'max' });
    expect(created).toEqual([{ mimeType: MP4, videoBitsPerSecond: 25_000_000, audioBitsPerSecond: 192_000 }]);
    expect(take.name).toMatch(/\.mp4$/);
    expect(toast.info).not.toHaveBeenCalled();
  });

  it('records WebM on request, and falls back to WebM with a notice where MP4 is unavailable', async () => {
    supported = [MP4, VP9];
    expect((await record(false, { format: 'webm', quality: 'standard' })).name).toMatch(/\.webm$/);
    expect(created[0]).toMatchObject({ mimeType: VP9, videoBitsPerSecond: 8_000_000 });
    supported = [VP9];
    expect((await record(false, { format: 'mp4', quality: 'high' })).name).toMatch(/\.webm$/);
    expect(created[1]).toMatchObject({ mimeType: VP9, videoBitsPerSecond: 16_000_000 });
    expect(toast.info).toHaveBeenCalledWith("This browser can't record MP4, so this take is WebM.");
  });

  it('reports what this browser can encode', () => {
    supported = ['video/mp4'];
    expect([recordingType('mp4'), recordingType('webm'), pickRecordingType('webm')]).toEqual(['video/mp4', undefined, 'video/mp4']);
    supported = [];
    expect(pickRecordingType('mp4')).toBeUndefined();
  });

  it('defaults to high-quality MP4 and repairs unknown saved choices', () => {
    expect(renderHook(useStudioSettings).result.current.settings).toMatchObject({ recordingFormat: 'mp4', recordingQuality: 'high' });
    localStorage.setItem('couture-shorts:v1', JSON.stringify({ recordingFormat: 'webm', recordingQuality: 'max' }));
    expect(renderHook(useStudioSettings).result.current.settings).toMatchObject({ recordingFormat: 'webm', recordingQuality: 'max' });
    localStorage.setItem('couture-shorts:v1', JSON.stringify({ recordingFormat: 'avi', recordingQuality: 'ultra' }));
    expect(renderHook(useStudioSettings).result.current.settings).toMatchObject({ recordingFormat: 'mp4', recordingQuality: 'high' });
  });
});
