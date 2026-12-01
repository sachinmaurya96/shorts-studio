import { Check } from 'lucide-react';
import { cameraBackgrounds, cameraBackgroundPreset } from '../lib/cameraBackgrounds';
import type { CameraPresetId } from '../types';
import { cn } from '@/lib/utils';

export function CameraBackgroundGallery({ value, onChange }: { value: CameraPresetId; onChange: (value: CameraPresetId) => void }) {
  const selected = cameraBackgroundPreset(value);
  return <div className="mt-4">
    <div className="mb-3 flex items-center justify-between gap-2"><h4 className="text-xs font-semibold">Ready for your next take</h4><span className="text-[10px] text-muted-foreground">4 studio looks</span></div>
    <div role="group" aria-label="Professional camera backgrounds" className="grid grid-cols-2 gap-2.5">
      {cameraBackgrounds.map(background => <button key={background.id} type="button" onClick={() => onChange(background.id)}
        aria-label={`Use ${background.name} background`} aria-pressed={selected.id === background.id}
        className={cn('group overflow-hidden rounded-xl border bg-background text-left transition-colors focus-visible:ring-2 focus-visible:ring-blue-400', selected.id === background.id ? 'border-blue-400 ring-1 ring-blue-400/30' : 'border-border hover:border-blue-400/60')}>
        <span className="relative block aspect-video overflow-hidden">
          <img src={background.thumbnail} alt={background.alt} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
          {selected.id === background.id && <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-blue-400 text-slate-950"><Check className="h-3 w-3" /></span>}
        </span>
        <span className="block px-2.5 py-2"><span className="block text-xs font-semibold leading-snug">{background.name}</span><span className="mt-1 block text-[10px] text-muted-foreground">{background.mood}</span></span>
      </button>)}
    </div>
    <p className="mt-3 text-xs leading-relaxed text-muted-foreground"><span className="font-medium text-foreground">{selected.name}</span> is selected. Your camera appears in front of this scene.</p>
  </div>;
}
