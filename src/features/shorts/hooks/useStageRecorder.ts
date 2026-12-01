import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { toast } from 'sonner';
import { useLocalState } from '@/hooks/useLocalState';
import { deleteMedia, readLocal, storeMedia } from '@/lib/storage';

export interface SavedRecording { id: string; url: string; name: string; createdAt: string; seconds: number; size: number }
export type RecorderStatus = 'idle' | 'starting' | 'recording' | 'paused' | 'saving';

export function useStageRecorder(stageRef: RefObject<HTMLDivElement>) {
  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [recordings, setRecordings] = useLocalState<SavedRecording[]>('couture-recordings:v1', []);
  const [deletingRecording, setDeletingRecording] = useState<string | null>(null);
  const deletingRef = useRef(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const activeRef = useRef(false);
  const secondsRef = useRef(0);
  const micRef = useRef<MediaStream | null>(null);
  const cleanupRef = useRef<() => void>(() => {});
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      cleanupRef.current();
    };
  }, []);
  useEffect(() => {
    if (status !== 'recording') return;
    const timer = window.setInterval(() => { secondsRef.current += 1; setSeconds(secondsRef.current); }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);
  useEffect(() => {
    if (status === 'idle') return;
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [status]);

  const start = useCallback(async (microphone: boolean) => {
    if (activeRef.current || deletingRef.current) return;
    activeRef.current = true; setStatus('starting'); setError(null);
    let captured: MediaStream | null = null;
    try {
      const source = stageRef.current?.querySelector<HTMLCanvasElement>('[data-recording-stage]');
      if (!source || !source.captureStream || typeof MediaRecorder === 'undefined')
        throw new Error('Recording is unavailable in this browser. Try a current Chrome, Edge, Firefox, or Safari browser.');
      if (microphone) {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone access requires HTTPS or localhost.');
        micRef.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false });
      }
      if (!mounted.current) { micRef.current?.getTracks().forEach(track => track.stop()); activeRef.current = false; return; }
      const output = document.createElement('canvas');
      output.width = source.width; output.height = source.height;
      const ctx = output.getContext('2d');
      if (!ctx) throw new Error('Could not prepare the recording canvas.');
      let frame = 0;
      let last = 0;
      const draw = (time: number) => {
        if (time - last >= 1000 / 30) {
          ctx.drawImage(source, 0, 0, output.width, output.height);
          const drawing = stageRef.current?.querySelector<HTMLCanvasElement>('[data-drawing-canvas]');
          if (drawing) ctx.drawImage(drawing, 0, 0, output.width, output.height);
          last = time;
        }
        frame = requestAnimationFrame(draw);
      };
      ctx.drawImage(source, 0, 0);
      frame = requestAnimationFrame(draw);
      captured = output.captureStream(30);
      micRef.current?.getAudioTracks().forEach(track => captured!.addTrack(track));
      cleanupRef.current = () => {
        cancelAnimationFrame(frame);
        captured?.getTracks().forEach(track => track.stop());
        micRef.current?.getTracks().forEach(track => track.stop());
        micRef.current = null;
      };
      const mimeType = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
        .find(type => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(captured, { ...(mimeType ? { mimeType } : {}), videoBitsPerSecond: 6_000_000 });
      const chunks: Blob[] = [];
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.onerror = () => { setError('Recording was interrupted. Any captured video will be saved.'); if (recorder.state !== 'inactive') recorder.stop(); };
      recorder.onstop = async () => {
        cleanupRef.current();
        setStatus('saving');
        const blob = new Blob(chunks, { type: recorder.mimeType || mimeType || 'video/webm' });
        const extension = blob.type.includes('mp4') ? 'mp4' : 'webm';
        const name = `couture-short-${new Date().toISOString().replace(/[:.]/g, '-')}.${extension}`;
        if (blob.size) {
          try {
            const url = await storeMedia(blob);
            const saved = [{ id: crypto.randomUUID(), url, name, createdAt: new Date().toISOString(), seconds: secondsRef.current, size: blob.size }, ...readLocal<SavedRecording[]>('couture-recordings:v1', [])];
            localStorage.setItem('couture-recordings:v1', JSON.stringify(saved));
            setRecordings(saved);
            toast.success('Your Short is saved. Preview or download it below.');
          } catch {
            // Preserve the take as a download when browser storage cannot accept it.
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a'); link.href = url; link.download = name; link.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
            setError('Browser storage is full. Your recording was downloaded instead.');
          }
        } else setError('No video was captured. Please try recording again.');
        activeRef.current = false;
        if (mounted.current) setStatus('idle');
      };
      recorderRef.current = recorder;
      secondsRef.current = 0; setSeconds(0);
      recorder.start(1000); setStatus('recording');
    } catch (err) {
      cleanupRef.current();
      captured?.getTracks().forEach(track => track.stop());
      micRef.current?.getTracks().forEach(track => track.stop());
      setError(err instanceof DOMException && err.name === 'NotAllowedError'
        ? 'Microphone permission was denied. Allow access, or turn the microphone off and record silently.'
        : err instanceof Error ? err.message : 'Could not start recording. Please try again.');
      activeRef.current = false; setStatus('idle');
    }
  }, [stageRef, setRecordings]);

  const deleteRecording = useCallback(async (id: string) => {
    if (activeRef.current || deletingRef.current) return false;
    const saved = readLocal<SavedRecording[]>('couture-recordings:v1', []);
    const recording = saved.find(item => item.id === id);
    if (!recording) return false;
    const remaining = saved.filter(item => item.id !== id);
    deletingRef.current = true;
    setDeletingRecording(id);
    let removedMetadata = false;
    try {
      // Persist the smaller list first; a failed metadata write must never erase the video.
      localStorage.setItem('couture-recordings:v1', JSON.stringify(remaining));
      removedMetadata = true;
      if (!remaining.some(item => item.url === recording.url)) await deleteMedia(recording.url);
      setRecordings(remaining);
      toast.success('Recording deleted.');
      return true;
    } catch {
      if (removedMetadata) {
        try { localStorage.setItem('couture-recordings:v1', JSON.stringify(saved)); }
        catch { toast.error('Could not restore the recording list. Reload to check your saved takes.'); }
      }
      toast.error('Could not delete this recording. Please try again.');
      return false;
    } finally {
      deletingRef.current = false;
      if (mounted.current) setDeletingRecording(null);
    }
  }, [setRecordings]);

  const pause = useCallback(() => { if (recorderRef.current?.state === 'recording') { recorderRef.current.pause(); setStatus('paused'); } }, []);
  const resume = useCallback(() => { if (recorderRef.current?.state === 'paused') { recorderRef.current.resume(); setStatus('recording'); } }, []);
  const stop = useCallback(() => { if (recorderRef.current && recorderRef.current.state !== 'inactive') { setStatus('saving'); recorderRef.current.stop(); } }, []);
  const setMuted = useCallback((muted: boolean) => { micRef.current?.getAudioTracks().forEach(track => { track.enabled = !muted; }); }, []);
  return { status, seconds, error, recordings, deletingRecording, deleteRecording, start, pause, resume, stop, setMuted };
}
