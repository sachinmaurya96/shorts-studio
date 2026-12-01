import { useRef, useState, type DragEvent } from 'react';
import { Check, ImagePlus, Loader2, X, Film } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { PersistentMedia } from '@/components/PersistentMedia';
import { useLocalState } from '@/hooks/useLocalState';
import { readLocal, storeMedia } from '@/lib/storage';
import { toast } from 'sonner';
import { useFacts } from '../state/facts-context';
import { emptyDraft } from '../lib/factLibrary';
import type { Fact, FactDraft, FactMedia } from '../types';

function legacyDraft(): FactDraft {
  const legacy = readLocal<{ headline?: string; description?: string; mediaItems?: FactMedia[] }>('couture-editor:v1', {});
  return { ...emptyDraft, headline: legacy.headline || '', description: legacy.description || '', media: { items: legacy.mediaItems || [] } };
}
export function FactEditor({ fact, onClose, onSaved }: { fact: Fact | null; onClose: () => void; onSaved: (id: string) => void }) {
  const { facts, addFact, updateFact } = useFacts();
  const [draft, setDraft] = useLocalState<FactDraft>(`couture-fact-draft:${fact?.id || 'new'}`, fact || legacyDraft());
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const patch = (value: Partial<FactDraft>) => setDraft(prev => ({ ...prev, ...value }));
  const upload = async (files: File[]) => {
    if (uploading) return;
    setUploading(true);
    try {
      const items: FactMedia[] = [];
      for (const file of files) {
        if (!/^(image|video)\//.test(file.type)) { toast.error(`${file.name}: choose an image or video.`); continue; }
        if (file.size > 100 * 1024 * 1024) { toast.error(`${file.name} is larger than 100 MB. Use a shorter or compressed clip.`); continue; }
        items.push({ type: file.type.startsWith('video/') ? 'video' : 'image', name: file.name, url: await storeMedia(file), presentation: { fit: 'contain' } });
      }
      setDraft(prev => ({ ...prev, media: { items: [...prev.media.items, ...items] } }));
    } catch { toast.error('Could not save the upload. Check your browser storage and try again.'); }
    finally { setUploading(false); if (fileInput.current) fileInput.current.value = ''; }
  };
  const drop = (event: DragEvent) => { event.preventDefault(); setDragging(false); void upload(Array.from(event.dataTransfer.files)); };
  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.headline.trim() || uploading) return;
    const latestFact = facts.find(item => item.id === fact?.id);
    const media = { items: draft.media.items.map((item, index) => {
      const latest = latestFact?.media.items[index]?.url === item.url ? latestFact.media.items[index] : latestFact?.media.items.find(existing => existing.url === item.url);
      return latest?.presentation ? { ...item, presentation: latest.presentation } : item;
    }) };
    const value = { ...draft, media, headline: draft.headline.trim(), description: draft.description.trim(), notes: draft.notes.trim(), source: draft.source.trim() };
    const id = fact?.id || addFact(value);
    if (fact) updateFact(id, value);
    else { setDraft(emptyDraft); try { localStorage.removeItem('couture-editor:v1'); } catch { /* The new draft remains in app state. */ } }
    toast.success(fact ? 'Fact updated.' : 'Fact added to your lineup.');
    onSaved(id); onClose();
  };
  const words = `${draft.headline} ${draft.description}`.trim().split(/\s+/).filter(Boolean).length;
  return <Dialog open onOpenChange={open => { if (!open && !uploading) onClose(); }}>
    <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto border-border bg-card p-0" onInteractOutside={event => { if (uploading) event.preventDefault(); }}>
      <DialogHeader className="border-b border-border p-6 pb-5"><DialogTitle className="text-xl">{fact ? 'Fine-tune your fact' : 'A new spark of curiosity'}</DialogTitle><DialogDescription>Add your hook, the story behind it, and visuals. Your draft saves as you write.</DialogDescription></DialogHeader>
      <form onSubmit={save} className="space-y-5 p-6 pt-0">
        <div><label htmlFor="fact-headline" className="field-label">The hook <span className="text-blue-300">*</span></label><Input id="fact-headline" autoFocus value={draft.headline} maxLength={300} required onChange={e => patch({ headline: e.target.value })} placeholder="What’s the one thing that will make someone stop scrolling?" className="mt-2 h-12" /><p className="mt-1.5 text-right text-xs text-muted-foreground">{draft.headline.length}/300</p></div>
        <div><label htmlFor="fact-description" className="field-label">On-screen explanation</label><Textarea id="fact-description" value={draft.description} maxLength={1600} onChange={e => patch({ description: e.target.value })} placeholder="Keep it clear, surprising, and easy to say aloud…" rows={4} className="mt-2" /><p className="mt-2 text-xs text-muted-foreground">{words} words · about {Math.max(1, Math.round(words / 2.4))} seconds at a natural pace</p></div>
        <div><div className="mb-2 flex items-center justify-between"><span className="field-label">Visuals</span><span className="text-xs text-muted-foreground">Images or video · up to 100 MB each</span></div>
          <input ref={fileInput} type="file" accept="image/*,video/*" multiple className="hidden" aria-label="Upload fact visuals" onChange={e => { if (e.target.files) void upload(Array.from(e.target.files)); }} />
          <button type="button" disabled={uploading} onClick={() => fileInput.current?.click()} onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={drop} className={`flex w-full flex-col items-center gap-2 rounded-xl border border-dashed p-5 text-sm transition-colors ${dragging ? 'border-blue-300 bg-blue-400/10' : 'border-border bg-background/30 hover:border-blue-400/50'}`}>
            {uploading ? <Loader2 className="h-6 w-6 animate-spin text-blue-300" /> : <ImagePlus className="h-6 w-6 text-blue-300" />}<span>{uploading ? 'Saving your visuals…' : 'Drop visuals here, or browse files'}</span></button>
          {draft.media.items.length > 0 && <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">{draft.media.items.map((item, index) => <div key={`${item.url}-${index}`} className="relative overflow-hidden rounded-lg border border-border"><PersistentMedia type={item.type} src={item.url} muted className="aspect-square w-full object-cover" /><button type="button" onClick={() => patch({ media: { items: draft.media.items.filter((_, i) => i !== index) } })} aria-label={`Remove ${item.name || 'visual'}`} className="absolute right-1 top-1 rounded-full bg-slate-950/90 p-1.5 text-white"><X className="h-3 w-3" /></button><span className="absolute bottom-1 left-1 flex items-center gap-1 rounded bg-slate-950/80 px-1.5 py-1 text-[10px] text-white">{item.type === 'video' && <Film className="h-3 w-3" />}Visual {index + 1}</span></div>)}</div>}
        </div>
        <details className="rounded-xl border border-border p-4" open={!!draft.notes || !!draft.source}><summary className="cursor-pointer text-sm font-medium">Presenter notes & source <span className="ml-1 text-xs font-normal text-muted-foreground">Private, outside the recording</span></summary><div className="mt-4 space-y-4"><div><label htmlFor="fact-notes" className="field-label">Your talking points</label><Textarea id="fact-notes" maxLength={4000} value={draft.notes} onChange={e => patch({ notes: e.target.value })} placeholder="The extra detail you want to remember while recording…" className="mt-2" /></div><div><label htmlFor="fact-source" className="field-label">Source or reference</label><Input id="fact-source" maxLength={500} value={draft.source} onChange={e => patch({ source: e.target.value })} placeholder="A reference link or source name" className="mt-2" /></div></div></details>
        <div className="flex items-center justify-between border-t border-border pt-4"><p className="flex items-center gap-1 text-xs text-muted-foreground"><Check className="h-3 w-3 text-emerald-400" /> Draft saved on this browser</p><Button type="submit" disabled={!draft.headline.trim() || uploading} className="gap-2"><Check className="h-4 w-4" />{fact ? 'Save changes' : 'Add to lineup'}</Button></div>
      </form>
    </DialogContent>
  </Dialog>;
}
