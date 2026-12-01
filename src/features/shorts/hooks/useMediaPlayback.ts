import { useCallback, useEffect, useRef, useState } from 'react';
import { useMediaUrl } from '@/hooks/useMediaUrl';
import type { FactMedia, MediaPresentation } from '../types';

export function useMediaPlayback(asset: FactMedia | undefined, key: string, recordingPaused: boolean, presentation: MediaPresentation) {
  const { url, error: storageError } = useMediaUrl(asset?.url);
  const [state, setState] = useState<{
    key: string; element: HTMLImageElement | HTMLVideoElement | null;
    playing: boolean; time: number; duration: number; loading: boolean; error: boolean; notice: string | null;
  }>({ key: '', element: null, playing: false, time: 0, duration: 0, loading: false, error: false, notice: null });
  const wantsPlay = useRef(true);
  const pausedRef = useRef(recordingPaused);
  pausedRef.current = recordingPaused;

  useEffect(() => {
    if (!url || !key) return;
    let disposed = false;
    const element = asset?.type === 'video' ? document.createElement('video') : new Image();
    const update = (patch: Partial<typeof state>) => { if (!disposed) setState(prev => prev.key === key ? { ...prev, ...patch } : prev); };
    wantsPlay.current = true;
    setState({ key, element, playing: false, time: 0, duration: 0, loading: true, error: false, notice: null });
    element.crossOrigin = 'anonymous';
    element.onerror = () => update({ error: true, loading: false, notice: 'This visual could not be loaded. Upload it again using Edit fact.' });
    if (element instanceof HTMLVideoElement) {
      element.muted = true; element.playsInline = true; element.preload = 'auto';
      const progress = () => update({ time: element.currentTime || 0, duration: Number.isFinite(element.duration) ? element.duration : 0 });
      element.onloadedmetadata = () => { progress(); update({ loading: false }); };
      element.ondurationchange = progress;
      element.ontimeupdate = progress;
      element.onseeked = progress;
      element.onplay = () => update({ playing: true, notice: null });
      element.onpause = () => update({ playing: false });
      element.onended = () => { if (!element.loop) wantsPlay.current = false; update({ playing: false }); };
      element.src = url;
    } else {
      element.onload = () => update({ loading: false });
      element.src = url;
    }
    return () => {
      disposed = true; element.onerror = null;
      if (element instanceof HTMLVideoElement) {
        element.onloadedmetadata = element.ondurationchange = element.ontimeupdate = element.onseeked = element.onplay = element.onpause = element.onended = null;
        element.pause(); element.removeAttribute('src'); element.load();
      } else element.onload = null;
    };
  // The source/key controls its lifetime; framing changes must preserve playback.
  }, [url, key, asset?.type]);

  const active = state.key === key && !!url;
  const element = active ? state.element : null;
  useEffect(() => {
    if (!(element instanceof HTMLVideoElement)) return;
    element.loop = presentation.loop;
    element.playbackRate = presentation.playbackRate;
  }, [element, presentation.loop, presentation.playbackRate]);
  const play = useCallback(() => {
    if (!(element instanceof HTMLVideoElement)) return;
    wantsPlay.current = true;
    if (pausedRef.current) return;
    void element.play().catch(error => {
      if (error?.name === 'AbortError' || !wantsPlay.current || pausedRef.current) return;
      setState(prev => prev.element === element ? { ...prev, playing: false, notice: 'Playback is paused. Press Play clip to continue.' } : prev);
    });
  }, [element]);
  const pause = useCallback(() => { wantsPlay.current = false; if (element instanceof HTMLVideoElement) element.pause(); }, [element]);
  useEffect(() => {
    if (!(element instanceof HTMLVideoElement)) return;
    if (recordingPaused) element.pause();
    else if (wantsPlay.current) play();
  }, [element, recordingPaused, play]);
  const seek = useCallback((time: number) => {
    if (!(element instanceof HTMLVideoElement) || element.readyState < 1) return;
    const max = Number.isFinite(element.duration) ? element.duration : Math.max(0, time);
    element.currentTime = Math.max(0, Math.min(time, max));
    setState(prev => ({ ...prev, time: element.currentTime }));
  }, [element]);
  const skip = useCallback((seconds: number) => { if (element instanceof HTMLVideoElement) seek(element.currentTime + seconds); }, [element, seek]);
  const step = useCallback((direction: -1 | 1) => { pause(); if (element instanceof HTMLVideoElement) seek(element.currentTime + direction / 30); }, [element, pause, seek]);
  const toggle = useCallback(() => { if (state.playing) pause(); else play(); }, [state.playing, pause, play]);
  return {
    element, playing: active && state.playing, time: active ? state.time : 0, duration: active ? state.duration : 0,
    loading: !!asset && (!active || state.loading), error: storageError || (active && state.error), notice: active ? state.notice : null,
    play, pause, toggle, seek, skip, step, restart: () => { seek(0); play(); },
  };
}
export type MediaPlayback = ReturnType<typeof useMediaPlayback>;
