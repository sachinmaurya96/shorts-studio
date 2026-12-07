import type { StudioSettings } from '../types';

type RecordingFormat = StudioSettings['recordingFormat'];
export interface RecordingOutput { format: RecordingFormat; quality: StudioSettings['recordingQuality'] }
/** MediaRecorder types for each container, best first; browsers report which ones they can encode. */
const candidates: Record<RecordingFormat, string[]> = {
  mp4: ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.4d0028,mp4a.40.2', 'video/mp4;codecs=avc1.42e028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1,opus', 'video/mp4'],
  webm: ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'],
};
export const recordingFormats: Record<RecordingFormat, string> = { mp4: 'MP4 · H.264', webm: 'WebM · VP9' };
/** Video bitrates for a 1080-pixel-wide take at 30 fps, with the approximate size of a minute of recording. */
export const recordingQualities: Record<StudioSettings['recordingQuality'], { label: string; video: number; perMinute: string }> = {
  standard: { label: 'Standard', video: 8_000_000, perMinute: '60 MB' },
  high: { label: 'High', video: 16_000_000, perMinute: '120 MB' },
  max: { label: 'Maximum', video: 25_000_000, perMinute: '190 MB' },
};

export function recordingType(format: RecordingFormat) {
  return typeof MediaRecorder === 'undefined' ? undefined : candidates[format].find(type => MediaRecorder.isTypeSupported(type));
}

/** The chosen container when this browser can record it, otherwise the other one. */
export function pickRecordingType(format: RecordingFormat) {
  return recordingType(format) ?? recordingType(format === 'mp4' ? 'webm' : 'mp4');
}
