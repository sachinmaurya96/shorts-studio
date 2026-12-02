import { useEffect, useRef, type RefObject } from 'react';
import type { Fact, StudioSettings, MediaPresentation } from '../types';
import { useMediaElement } from '../hooks/useMediaElement';
import { createFactTransition } from '../lib/factTransition';
import { outputFormat } from '../lib/outputFormats';

interface Props {
  fact: Fact; currentIndex: number; totalItems: number; settings: StudioSettings;
  stream: MediaStream | null; processedCamera: RefObject<HTMLCanvasElement | null>;
  media: HTMLImageElement | HTMLVideoElement | null; mediaError: boolean; framing: MediaPresentation;
}
export function ShortsFactsLayout(props: Props) {
  const format = outputFormat(props.settings.outputFormat);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraRef = useRef<HTMLVideoElement>(null);
  const background = useMediaElement(props.settings.contentBackground ? { type: 'image', url: props.settings.contentBackground } : undefined);
  const latest = useRef(props);
  latest.current = props;
  const latestMedia = useRef({ background });
  latestMedia.current = { background };
  useEffect(() => {
    const video = cameraRef.current;
    if (!video) return;
    video.srcObject = props.stream;
    if (props.stream) void video.play().catch(() => {});
    return () => { video.srcObject = null; };
  }, [props.stream]);
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const transition = createFactTransition(ctx);
    let frame = 0, last = 0;
    const draw = (time: number) => {
      if (time - last >= 1000 / 30) {
        const current = latest.current;
        transition.draw({ fact: current.fact, settings: current.settings,
          camera: current.processedCamera.current || cameraRef.current,
          media: current.media, framing: current.framing, background: latestMedia.current.background.element as HTMLImageElement | null,
          index: current.currentIndex, total: current.totalItems }, time, current.mediaError);
        last = time;
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); transition.dispose(); };
  }, []);
  return <div className="relative h-full w-full bg-slate-950">
    <video ref={cameraRef} autoPlay playsInline muted className="hidden" />
    <canvas ref={canvasRef} data-recording-stage width={format.width} height={format.height} className="h-full w-full" role="img" aria-label={`${format.ratio}, ${props.settings.layout} layout. Fact ${props.currentIndex + 1}: ${props.fact.headline}`} />
    <p className="sr-only">{props.fact.description}</p>
    {(props.mediaError || background.error) && <p className="absolute inset-x-4 top-12 rounded-lg bg-red-950/90 p-3 text-sm text-white" role="alert">A visual is unavailable. Upload it again using Edit fact or Appearance.</p>}
  </div>;
}
