import { useEffect, useState } from 'react';
import { useMediaUrl } from '@/hooks/useMediaUrl';
import type { FactMedia } from '../types';

export function useMediaElement(asset?: FactMedia, paused = false) {
  const { url, error: storageError } = useMediaUrl(asset?.url);
  const [state, setState] = useState<{ source: string; element: HTMLImageElement | HTMLVideoElement | null; error: boolean }>({ source: '', element: null, error: false });
  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    const element = asset?.type === 'video' ? document.createElement('video') : new Image();
    element.crossOrigin = 'anonymous';
    element.onerror = () => { if (!cancelled) setState({ source: url, element: null, error: true }); };
    element.src = url;
    if (element instanceof HTMLVideoElement) { element.muted = true; element.loop = true; element.playsInline = true; void element.play().catch(() => {}); }
    setState({ source: url, element, error: false });
    return () => { cancelled = true; element.onerror = null; if (element instanceof HTMLVideoElement) { element.pause(); element.removeAttribute('src'); element.load(); } };
  }, [url, asset?.type]);
  const element = state.source === url ? state.element : null;
  useEffect(() => {
    if (!(element instanceof HTMLVideoElement)) return;
    if (paused) element.pause(); else void element.play().catch(() => {});
  }, [element, paused]);
  return { element, error: storageError || (state.source === url && state.error) };
}
