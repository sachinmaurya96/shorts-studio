import { useEffect, useRef, useState } from 'react';
import { useMediaUrl } from '@/hooks/useMediaUrl';
import { drawFitted } from '../lib/canvas';
import { cameraBackgroundPreset } from '../lib/cameraBackgrounds';
import type { StudioSettings } from '../types';

export type BackgroundStatus = 'off' | 'waiting' | 'loading' | 'ready' | 'error';

export function useCameraBackground(stream: MediaStream | null, settings: StudioSettings) {
  const frameRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<BackgroundStatus>('off');
  const [error, setError] = useState<string | null>(null);
  const mode = settings.cameraBackground;
  const backgroundSource = mode === 'preset' ? cameraBackgroundPreset(settings.cameraBackgroundPreset).image : settings.cameraBackgroundImage;
  const { url: imageUrl, error: imageError } = useMediaUrl(backgroundSource);
  const usesImage = mode === 'image' || mode === 'preset';
  const color = settings.cameraBackgroundColor;
  const blur = settings.blurStrength;

  useEffect(() => {
    frameRef.current = null;
    setError(null);
    if (mode === 'none') { setStatus('off'); return; }
    if (!stream) { setStatus('waiting'); return; }
    if (usesImage && (!imageUrl || imageError)) {
      setStatus(imageError ? 'error' : 'waiting');
      setError(imageError ? 'The saved background image is unavailable. Please upload it again.' : null);
      return;
    }
    let disposed = false, animation = 0;
    let segmenter: import('@mediapipe/tasks-vision').ImageSegmenter | null = null;
    const video = document.createElement('video');
    video.muted = true; video.playsInline = true; video.srcObject = stream;
    const input = document.createElement('canvas');
    const output = document.createElement('canvas');
    const foreground = document.createElement('canvas');
    const mask = document.createElement('canvas');
    const inputCtx = input.getContext('2d');
    const outputCtx = output.getContext('2d');
    const foregroundCtx = foreground.getContext('2d');
    const maskCtx = mask.getContext('2d');
    setStatus('loading');
    let ready = false;
    let lastTime = -1;
    let lastTick = 0;
    const initialize = async () => {
      try {
        if (!inputCtx || !outputCtx || !foregroundCtx || !maskCtx) throw new Error('Canvas effects are unavailable.');
        const { FilesetResolver, ImageSegmenter } = await import('@mediapipe/tasks-vision');
        const fileset = await FilesetResolver.forVisionTasks(`${import.meta.env.BASE_URL}mediapipe`);
        if (disposed) return;
        const options = { baseOptions: { modelAssetPath: `${import.meta.env.BASE_URL}models/selfie_segmenter.tflite` }, runningMode: 'VIDEO' as const, outputCategoryMask: false, outputConfidenceMasks: true };
        try { segmenter = await ImageSegmenter.createFromOptions(fileset, { ...options, baseOptions: { ...options.baseOptions, delegate: 'GPU' } }); }
        catch { if (!disposed) segmenter = await ImageSegmenter.createFromOptions(fileset, { ...options, baseOptions: { ...options.baseOptions, delegate: 'CPU' } }); }
        if (disposed) { segmenter?.close(); segmenter = null; return; }
        const background = usesImage ? new Image() : null;
        if (background) { background.src = imageUrl; await background.decode(); }
        if (disposed) return;
        await video.play();
        if (disposed) { video.pause(); return; }
        const tick = (time: number) => {
          if (disposed) return;
          try {
            if (video.readyState >= 2 && video.currentTime !== lastTime && time - lastTick >= 1000 / 15) {
              lastTime = video.currentTime; lastTick = time;
              const width = 640, height = Math.max(1, Math.round(width * video.videoHeight / video.videoWidth));
              if (input.width !== width || input.height !== height) {
                input.width = output.width = foreground.width = width;
                input.height = output.height = foreground.height = height;
              }
              inputCtx.drawImage(video, 0, 0, width, height);
              segmenter!.segmentForVideo(input, time, result => {
                const confidence = result.confidenceMasks?.[1] ?? result.confidenceMasks?.[0];
                if (!confidence) throw new Error('No person mask was returned.');
                const values = confidence.getAsFloat32Array();
                mask.width = confidence.width; mask.height = confidence.height;
                const pixels = maskCtx.createImageData(mask.width, mask.height);
                for (let i = 0; i < values.length; i++) {
                  pixels.data[i * 4] = pixels.data[i * 4 + 1] = pixels.data[i * 4 + 2] = 255;
                  pixels.data[i * 4 + 3] = Math.round(Math.max(0, Math.min(1, (values[i] - .15) / .7)) * 255);
                }
                maskCtx.putImageData(pixels, 0, 0);
                foregroundCtx.clearRect(0, 0, width, height);
                foregroundCtx.globalCompositeOperation = 'source-over';
                foregroundCtx.drawImage(input, 0, 0);
                foregroundCtx.globalCompositeOperation = 'destination-in';
                foregroundCtx.filter = 'blur(2px)';
                foregroundCtx.drawImage(mask, 0, 0, width, height);
                foregroundCtx.filter = 'none';
                foregroundCtx.globalCompositeOperation = 'source-over';
                outputCtx.clearRect(0, 0, width, height);
                if (mode === 'blur') {
                  outputCtx.filter = `blur(${blur}px)`;
                  outputCtx.drawImage(input, -blur * 2, -blur * 2, width + blur * 4, height + blur * 4);
                  outputCtx.filter = 'none';
                } else if (background) drawFitted(outputCtx, background, background.naturalWidth, background.naturalHeight, 0, 0, width, height);
                else { outputCtx.fillStyle = color; outputCtx.fillRect(0, 0, width, height); }
                outputCtx.drawImage(foreground, 0, 0);
                frameRef.current = output;
                if (!ready) { ready = true; setStatus('ready'); }
              });
            }
            animation = requestAnimationFrame(tick);
          } catch {
            frameRef.current = null;
            setError('Camera effects stopped. Your original camera feed is being used. Try another effect or turn effects off.');
            setStatus('error');
            segmenter?.close(); segmenter = null;
          }
        };
        animation = requestAnimationFrame(tick);
      } catch {
        if (!disposed) { setStatus('error'); setError('Background effects could not load on this device. Your original camera feed is still available.'); }
      }
    };
    void initialize();
    return () => { disposed = true; cancelAnimationFrame(animation); video.pause(); video.srcObject = null; segmenter?.close(); segmenter = null; frameRef.current = null; };
  }, [stream, mode, usesImage, color, blur, imageUrl, imageError]);
  return { frameRef, status, error };
}
