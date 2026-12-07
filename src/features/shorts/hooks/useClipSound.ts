import { useEffect, useRef, useState } from 'react';
import { audioMix, connectClip } from '../lib/clipAudio';

/** Plays the active clip's sound, once the page has been clicked or typed in as browsers require. */
export function useClipSound(element: HTMLImageElement | HTMLVideoElement | null, volume: number) {
  const [unlocked, setUnlocked] = useState(() => !!navigator.userActivation?.hasBeenActive);
  const clip = useRef<ReturnType<typeof connectClip>>(null);
  useEffect(() => {
    if (unlocked) return;
    // Resuming inside the gesture lets the browser start audio.
    const unlock = () => { audioMix(); setUnlocked(true); };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
    return () => { window.removeEventListener('pointerdown', unlock, true); window.removeEventListener('keydown', unlock, true); };
  }, [unlocked]);
  useEffect(() => {
    if (!unlocked || !(element instanceof HTMLVideoElement)) return;
    const connected = connectClip(element);
    clip.current = connected;
    return () => { connected?.disconnect(); clip.current = null; };
  }, [unlocked, element]);
  useEffect(() => { clip.current?.setVolume(volume); }, [unlocked, element, volume]);
}
