import { Check } from 'lucide-react';
import type { CameraLayout } from '../types';
import { cn } from '@/lib/utils';

const cameraLayouts: { id: CameraLayout; title: string; hint: string; key: string }[] = [
  { id: 'split', title: 'Split screen', hint: 'Half content · half camera', key: '1' },
  { id: 'camera', title: 'Full camera', hint: 'You take the whole frame', key: '2' },
  { id: 'pip', title: 'Picture in picture', hint: 'Content + camera bottom right', key: '3' },
  { id: 'post', title: 'Social post', hint: 'Creator & small title · clip · camera bottom right', key: '4' },
];
export function LayoutPicker({ value, onChange, compact = false }: { value: CameraLayout; onChange: (value: CameraLayout) => void; compact?: boolean }) {
  return <div className={cn('grid gap-2', compact ? 'grid-cols-4' : 'grid-cols-1')} role="group" aria-label="Camera layout">
    {cameraLayouts.map(layout => <button key={layout.id} onClick={() => onChange(layout.id)} aria-pressed={value === layout.id}
      className={cn('layout-option', compact && 'flex-col !gap-2 !p-3 text-center', value === layout.id && 'is-selected')}>
      <span aria-hidden className={cn('layout-mini', layout.id)}><i /><b /></span>
      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{layout.title}</span>
        {!compact && <span className="mt-1 block text-xs text-muted-foreground">{layout.hint}</span>}</span>
      {!compact && <span className="flex h-6 w-6 items-center justify-center rounded-md border border-white/10 text-xs text-muted-foreground">{value === layout.id ? <Check className="h-3.5 w-3.5 text-blue-300" /> : layout.key}</span>}
    </button>)}
  </div>;
}
