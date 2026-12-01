import { useRef, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { PersistentMedia } from '@/components/PersistentMedia';
import { storeMedia } from '@/lib/storage';
import { toast } from 'sonner';
export function ImageUpload({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return <div className="mt-3"><input ref={input} type="file" accept="image/*" className="hidden" aria-label={label} onChange={async e => {
    const file = e.target.files?.[0]; if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Choose an image file.'); return; }
    if (file.size > 15 * 1024 * 1024) { toast.error('Choose a background image smaller than 15 MB.'); return; }
    setBusy(true);
    try { onChange(await storeMedia(file)); } catch { toast.error('Could not save the background image. Check browser storage and try again.'); }
    finally { setBusy(false); if (input.current) input.current.value = ''; }
  }} />
    {value && <div className="relative mb-2 overflow-hidden rounded-xl border border-border"><PersistentMedia type="image" src={value} className="h-24 w-full object-cover" /><button onClick={() => onChange('')} aria-label={`Remove ${label.toLowerCase()}`} className="absolute right-2 top-2 rounded-full bg-slate-950/80 p-1.5 text-white"><X className="h-3 w-3" /></button></div>}
    <button disabled={busy} onClick={() => input.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground hover:border-blue-400/50">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}{busy ? 'Saving image…' : label}</button>
  </div>;
}
