import { useState, useEffect, useRef, useCallback } from 'react';

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mounted = useRef(false);
  const starting = useRef(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isActive, setIsActive] = useState(false);

  const startCamera = useCallback(async () => {
    if (starting.current || streamRef.current) return;
    starting.current = true; setIsStarting(true); setError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera requires a secure connection (HTTPS or localhost).');
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false,
      });
      if (!mounted.current) { mediaStream.getTracks().forEach(track => track.stop()); return; }
      streamRef.current = mediaStream; setStream(mediaStream); setIsActive(true);
      if (videoRef.current) videoRef.current.srcObject = mediaStream;
      mediaStream.getVideoTracks()[0].onended = () => {
        streamRef.current = null; setStream(null); setIsActive(false);
        setError('Camera disconnected. Reconnect it and enable the camera again.');
      };
    } catch (err) {
      if (mounted.current) { setError(err instanceof Error && err.name === 'NotAllowedError'
        ? 'Camera permission was denied. Allow camera access in your browser and try again.'
        : 'Camera is unavailable. Check your device and close other apps using it.'); setIsActive(false); }
    } finally { starting.current = false; if (mounted.current) setIsStarting(false); }
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null; setStream(null); setIsActive(false); setError(null);
  }, []);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; streamRef.current?.getTracks().forEach(track => track.stop()); streamRef.current = null; };
  }, []);
  useEffect(() => { if (videoRef.current) videoRef.current.srcObject = stream; }, [stream]);
  const attachVideo = useCallback((el: HTMLVideoElement | null) => { if (el) el.srcObject = stream; }, [stream]);
  return { videoRef, isActive, isStarting, error, startCamera, stopCamera, stream, attachVideo };
}
