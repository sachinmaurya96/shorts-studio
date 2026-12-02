// Dev-only integration check. Use a disposable origin; no camera or microphone is requested.
import '/src/index.css';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ShortsFactsLayout } from '/src/features/shorts/components/ShortsFactsLayout';
import { useStageRecorder } from '/src/features/shorts/hooks/useStageRecorder';
import { createFactTransition } from '/src/features/shorts/lib/factTransition';
import { mediaPresentation } from '/src/features/shorts/lib/mediaPresentation';
import { defaultSettings } from '/src/features/shorts/lib/themes';
import { outputFormats } from '/src/features/shorts/lib/outputFormats';
import { resolveMedia } from '/src/lib/storage';
import type { Fact, StudioSettings } from '/src/features/shorts/types';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const assert = (condition: boolean, message: string) => { if (!condition) throw new Error(message); };
const base = { ...defaultSettings, outputFormat: 'landscape', layout: 'pip', showBrand: false, showCounter: false } as StudioSettings;
const framing = mediaPresentation(undefined, 'cover');
const makeFact = (id: string, url: string): Fact => ({ id, headline: '', description: '', source: '', notes: '', createdAt: '', media: { items: [{ type: 'image', url }] } });

async function colorImage(color: string) {
  const canvas = document.createElement('canvas'); canvas.width = 16; canvas.height = 16;
  const ctx = canvas.getContext('2d')!; ctx.fillStyle = color; ctx.fillRect(0, 0, 16, 16);
  const image = new Image(); image.src = canvas.toDataURL(); await image.decode(); return image;
}

function checkPixels(images: HTMLImageElement[]) {
  let combinations = 0;
  for (const [formatId, format] of Object.entries(outputFormats)) {
    for (const layout of ['split', 'pip'] as const) {
      const canvas = document.createElement('canvas'); canvas.width = format.width; canvas.height = format.height;
      const ctx = canvas.getContext('2d')!;
      const transition = createFactTransition(ctx);
      const settings = { ...base, outputFormat: formatId, layout } as StudioSettings;
      const frame = (index: number) => ({ fact: makeFact(String(index), images[index].src), settings, media: images[index], camera: null, background: null, framing, index, total: 2 });
      const sample = () => ctx.getImageData(Math.floor(format.width * .25), Math.floor(format.height * (layout === 'split' ? .125 : .25)), 1, 1).data;
      transition.draw(frame(0), 0);
      assert(sample()[0] >= 254 && sample()[2] <= 1, 'Initial fact should be fully visible');
      transition.draw(frame(1), 100);
      assert(sample()[0] >= 254 && sample()[2] <= 1, 'Fade must start from outgoing fact');
      transition.draw(frame(1), 250);
      assert(Math.abs(sample()[0] - 128) <= 3 && Math.abs(sample()[2] - 128) <= 3, `At 150 ms, both facts should contribute equally (${formatId}/${layout}: ${[...sample()]})`);
      transition.draw(frame(0), 260);
      assert(Math.abs(sample()[0] - 128) <= 3 && Math.abs(sample()[2] - 128) <= 3, `Rapid navigation should preserve the displayed blend (${formatId}/${layout}: ${[...sample()]})`);
      transition.draw(frame(0), 560);
      assert(sample()[0] >= 254 && sample()[2] <= 1, `Fade should finish at exactly 300 ms (${formatId}/${layout}: ${[...sample()]})`);
      transition.dispose(); combinations++;
    }
  }
  return combinations;
}

export function FactTransitionCheck() {
  const [images, setImages] = useState<HTMLImageElement[]>([]);
  const [index, setIndex] = useState(0);
  const [settings, setSettings] = useState(base);
  const [status, setStatus] = useState('Preparing test images…');
  const [playbackUrl, setPlaybackUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const camera = useRef<HTMLCanvasElement | null>(null);
  const recorder = useStageRecorder(stage);
  const initialCanvas = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => { void Promise.all([colorImage('#ff0000'), colorImage('#0000ff')]).then(loaded => { setImages(loaded); setStatus('Ready.'); }); }, []);
  useEffect(() => {
    if (!recorder.recordings.length) return;
    void resolveMedia(recorder.recordings[0].url).then(setPlaybackUrl);
  }, [recorder.recordings]);
  const run = async () => {
    setBusy(true);
    try {
      const count = checkPixels(images);
      initialCanvas.current = stage.current!.querySelector('canvas');
      setStatus(`PASS: ${count} format/layout pixel checks, 300 ms timing, and rapid navigation. Recording…`);
      setIndex(0); setSettings(base); await delay(400);
      await recorder.start(false);
      await delay(400); setIndex(1);
      await delay(700); recorder.pause();
      await delay(150); recorder.resume(); setSettings({ ...base, layout: 'split' }); setIndex(0);
      await delay(600);
      assert(stage.current!.querySelector('canvas') === initialCanvas.current, 'Recording source canvas was replaced');
      recorder.stop();
      setStatus(`PASS: ${count} format/layout pixel checks; 300 ms fade and rapid navigation; recording with fact/layout changes and pause/resume; stable canvas. Saved playback below.`);
    } catch (error) { recorder.stop(); setStatus(`FAIL: ${error.message}`); }
    finally { setBusy(false); }
  };
  return <main style={{ fontFamily: 'system-ui', padding: 24 }}>
    <h1>Fact transition verification</h1><p>300 ms canvas crossfade. Synthetic images only; no camera or microphone access.</p>
    <button disabled={images.length !== 2 || busy || recorder.status !== 'idle'} onClick={run}>Verify fades and recording</button>
    <p role="status">{status}</p><p>Recorder: {recorder.status} · {recorder.recordings.length} saved {recorder.error}</p>
    <div ref={stage} style={{ width: 640, height: 360, position: 'relative' }}>{images.length === 2 && <ShortsFactsLayout fact={makeFact(String(index), images[index].src)} currentIndex={index} totalItems={2} settings={settings} stream={null} processedCamera={camera} media={images[index]} mediaError={false} framing={framing} />}</div>
    {playbackUrl && <><h2>Saved take</h2><video src={playbackUrl} controls muted playsInline width={640} onLoadedMetadata={event => {
      const video = event.currentTarget;
      assert(video.videoWidth === 1920 && video.videoHeight === 1080, 'Saved video dimensions changed');
      void video.play().catch(() => {});
    }} /><p>Loaded from IndexedDB. Reload to verify the take persists.</p></>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<FactTransitionCheck />);
