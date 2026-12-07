import { Camera, CameraOff, FlipHorizontal, Mic, MicOff, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SettingRange, SettingToggle } from './SettingControls';
import { ImageUpload } from './ImageUpload';
import { CameraBackgroundGallery } from './CameraBackgroundGallery';
import type { StudioSettings } from '../types';
import type { useCamera } from '../hooks/useCamera';
import type { BackgroundStatus } from '../hooks/useCameraBackground';
import { cn } from '@/lib/utils';

type Props = {
  camera: ReturnType<typeof useCamera>; settings: StudioSettings; onChange: (patch: Partial<StudioSettings>) => void;
  locked: boolean; recording: boolean; muted: boolean; onMute: () => void;
  effectStatus: BackgroundStatus; effectError: string | null;
};
export function CameraPanel({ camera, settings, onChange, locked, recording, muted, onMute, effectStatus, effectError }: Props) {
  return <section className="studio-panel">
    <h2 className="mb-4 text-sm font-semibold">Camera & sound</h2>
    <Button variant={camera.isActive ? 'outline' : 'secondary'} onClick={() => camera.isActive ? camera.stopCamera() : void camera.startCamera()} disabled={camera.isStarting} className="w-full gap-2">{camera.isActive ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}{camera.isStarting ? 'Connecting…' : camera.isActive ? 'Turn camera off' : 'Enable camera'}</Button>
    {camera.error && <p role="alert" className="mt-3 text-xs leading-relaxed text-amber-400">{camera.error}</p>}
    <SettingToggle id="mirror" label={<span className="flex items-center gap-2"><FlipHorizontal className="h-4 w-4 text-muted-foreground" />Mirror camera</span>} value={settings.mirror} onChange={mirror => onChange({ mirror })} />
    <SettingRange id="camera-zoom" label="Camera zoom" min={1} max={2.5} value={settings.cameraZoom} display={`${settings.cameraZoom.toFixed(1)}×`} onChange={cameraZoom => onChange({ cameraZoom })} />
    <SettingRange id="camera-brightness" label="Lighting" min={.6} max={1.5} value={settings.cameraBrightness} display={`${Math.round(settings.cameraBrightness * 100)}%`} onChange={cameraBrightness => onChange({ cameraBrightness })} />
    <div className="mt-4 border-t border-border pt-4"><h3 className="mb-1 flex items-center gap-2 text-sm font-medium"><Sparkles className="h-4 w-4 text-blue-300" />Camera background</h3><p className="mb-3 text-xs leading-relaxed text-muted-foreground">Keep yourself in focus. Change what’s behind you.</p>
      <div className="grid grid-cols-2 gap-2">{(['none', 'blur', 'color', 'image'] as const).map(mode => <button key={mode} aria-pressed={settings.cameraBackground === mode} onClick={() => onChange({ cameraBackground: mode })} className={cn('rounded-lg border px-3 py-2.5 text-sm transition-colors', settings.cameraBackground === mode ? 'border-blue-400/60 bg-blue-400/10 text-blue-300' : 'border-border text-muted-foreground hover:bg-muted')}>{({ none: 'Original', blur: 'Soft blur', color: 'Solid color', image: 'Your image' })[mode]}</button>)}</div>
      <button type="button" aria-pressed={settings.cameraBackground === 'preset'} onClick={() => onChange({ cameraBackground: 'preset' })}
        className={cn('mt-2 flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-3 text-sm transition-colors', settings.cameraBackground === 'preset' ? 'border-blue-400/60 bg-blue-400/10 text-blue-300' : 'border-blue-400/20 bg-blue-400/5 text-foreground hover:border-blue-400/50')}>
        <span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-blue-300" />Studio backgrounds</span><span className="rounded-md bg-blue-400/10 px-1.5 py-0.5 text-[10px] font-medium text-blue-300">4 looks</span>
      </button>
      {settings.cameraBackground === 'preset' && <CameraBackgroundGallery value={settings.cameraBackgroundPreset} onChange={cameraBackgroundPreset => onChange({ cameraBackground: 'preset', cameraBackgroundPreset })} />}
      {settings.cameraBackground === 'blur' && <SettingRange id="blur-strength" label="Blur strength" min={4} max={28} step={2} value={settings.blurStrength} display={`${settings.blurStrength}px`} onChange={blurStrength => onChange({ blurStrength })} />}
      {settings.cameraBackground === 'color' && <label className="mt-3 flex items-center justify-between text-sm">Background color<input type="color" value={settings.cameraBackgroundColor} onChange={e => onChange({ cameraBackgroundColor: e.target.value })} aria-label="Camera background color" className="h-9 w-12 cursor-pointer rounded-md bg-transparent" /></label>}
      {settings.cameraBackground === 'image' && <ImageUpload label="Upload camera background" value={settings.cameraBackgroundImage} onChange={cameraBackgroundImage => onChange({ cameraBackgroundImage })} />}
      {settings.cameraBackground !== 'none' && <p className="mt-3 text-xs leading-relaxed text-muted-foreground" role="status">{effectStatus === 'loading' ? 'Preparing the background effect…' : effectStatus === 'ready' ? 'Background effect is active in preview and recordings.' : effectStatus === 'waiting' ? settings.cameraBackground === 'image' && !settings.cameraBackgroundImage ? 'Upload an image, then enable your camera.' : 'Enable your camera to preview this effect.' : effectStatus === 'error' ? 'Using your original camera feed.' : ''}</p>}
      {effectError && <p className="mt-2 text-xs leading-relaxed text-amber-400" role="alert">{effectError}</p>}
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Best with even lighting. Effects may soften hair and edges.</p>
    </div>
    <div className="mt-5 border-t border-border"><SettingToggle id="microphone" label={<span className="flex items-center gap-2"><Mic className="h-4 w-4 text-muted-foreground" />Include microphone</span>} value={settings.microphone} disabled={locked} onChange={microphone => onChange({ microphone })} />
      <p className="text-xs leading-relaxed text-muted-foreground">{settings.microphone ? 'Records your voice with the clip sound. Use headphones so the microphone does not pick up the clip a second time.' : 'Your voice is left out. Clip sound is still recorded unless you mute it under the preview.'}</p>
      {recording && settings.microphone && <Button variant="outline" className="mt-3 w-full gap-2" onClick={onMute}>{muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}{muted ? 'Unmute microphone' : 'Mute microphone'}</Button>}
    </div>
  </section>;
}
