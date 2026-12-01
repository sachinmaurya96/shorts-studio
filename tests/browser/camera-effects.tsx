// Manual browser integration check. Uses a synthetic stream, never a webcam.
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useCameraBackground } from '/src/features/shorts/hooks/useCameraBackground';
import { defaultSettings } from '/src/features/shorts/lib/themes';

export function CameraCheck() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [mode, setMode] = useState<'blur' | 'color' | 'image' | 'preset'>('blur');
  const [sample, setSample] = useState('');
  const effect = useCameraBackground(stream, { ...defaultSettings, cameraBackground: mode, cameraBackgroundImage: sample });
  useEffect(() => {
    const canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 360;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#dbeafe'; ctx.fillRect(0, 0, 640, 360);
    ctx.fillStyle = '#172554'; ctx.beginPath(); ctx.arc(320, 130, 55, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(320, 340, 135, 150, 0, Math.PI, 0); ctx.fill();
    setSample(canvas.toDataURL());
    const captured = canvas.captureStream(15); setStream(captured);
    const timer = setInterval(() => { ctx.fillStyle = '#93c5fd'; ctx.fillRect(0, 0, 10, 10); }, 100);
    return () => { clearInterval(timer); captured.getTracks().forEach(track => track.stop()); };
  }, []);
  return <main style={{ fontFamily: 'system-ui', padding: 30 }}><h1>Local camera background pipeline</h1><p>Synthetic input only. No camera or microphone access.</p><p role="status">{effect.status === 'ready' ? `PASS: ${mode} effect produced a composited frame from the bundled model.` : `${effect.status}: ${effect.error || 'Initializing local model and runtime…'}`}</p><p>Output: {effect.frameRef.current?.width || 0} × {effect.frameRef.current?.height || 0}</p>{(['blur', 'color', 'image', 'preset'] as const).map(value => <button key={value} onClick={() => setMode(value)} style={{ margin: 6, padding: 12 }}>Test {value}</button>)}</main>;
}
createRoot(document.getElementById('root')!).render(<CameraCheck />);
