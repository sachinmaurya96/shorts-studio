import { ArrowDown, ArrowUp, Copy, Pencil, Play, Plus, Trash2, Image } from 'lucide-react';
import { toast } from 'sonner';
import { useFacts } from '../state/facts-context';
import { cn } from '@/lib/utils';
import type { Fact } from '../types';

export function FactLineup({ activeId, onSelect, onEdit, onAdd, locked }: { activeId?: string; onSelect: (id: string) => void; onEdit: (fact: Fact) => void; onAdd: () => void; locked: boolean }) {
  const { facts, moveFact, duplicateFact, removeFact, restoreFact } = useFacts();
  return <section className="studio-panel">
    <div className="mb-1 flex items-center justify-between"><h2 className="text-sm font-semibold">Your fact lineup</h2><span className="rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">{facts.length} {facts.length === 1 ? 'fact' : 'facts'}</span></div>
    <p className="mb-4 text-xs leading-relaxed text-muted-foreground">{locked ? 'Click a fact to bring it on screen. Stop recording to edit your lineup.' : 'Add, arrange, and polish your story right here.'}</p>
    <div className="max-h-[350px] space-y-2 overflow-y-auto">{facts.map((fact, index) => <div key={fact.id} className={cn('lineup-card', fact.id === activeId && 'is-current')}>
      <button onClick={() => onSelect(fact.id)} aria-current={fact.id === activeId ? 'step' : undefined} className="flex w-full items-start gap-3 p-3 text-left"><span className="fact-number">{fact.id === activeId ? <Play className="h-3 w-3 fill-current" /> : String(index + 1).padStart(2, '0')}</span><span className="min-w-0 flex-1"><span className="line-clamp-2 block text-sm leading-relaxed">{fact.headline}</span>{fact.media.items.length > 0 && <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Image className="h-3 w-3" />{fact.media.items.length} {fact.media.items.length === 1 ? 'visual' : 'visuals'}</span>}</span></button>
      <div className="flex justify-end gap-1 border-t border-border/50 px-2 py-1"><button disabled={locked || index === 0} onClick={() => moveFact(fact.id, -1)} className="studio-icon-button !h-7 !w-7" aria-label={`Move fact ${index + 1} up`}><ArrowUp className="h-3.5 w-3.5" /></button><button disabled={locked || index === facts.length - 1} onClick={() => moveFact(fact.id, 1)} className="studio-icon-button !h-7 !w-7" aria-label={`Move fact ${index + 1} down`}><ArrowDown className="h-3.5 w-3.5" /></button><button disabled={locked} onClick={() => { const id = duplicateFact(fact.id); if (id) onSelect(id); }} className="studio-icon-button !h-7 !w-7" aria-label={`Duplicate fact ${index + 1}`}><Copy className="h-3.5 w-3.5" /></button><button disabled={locked} onClick={() => onEdit(fact)} className="studio-icon-button !h-7 !w-7" aria-label={`Edit fact ${index + 1}`}><Pencil className="h-3.5 w-3.5" /></button><button disabled={locked} onClick={() => { removeFact(fact.id); toast('Fact removed from the lineup.', { action: { label: 'Undo', onClick: () => restoreFact(fact, index) } }); }} className="studio-icon-button !h-7 !w-7 hover:!text-red-400" aria-label={`Remove fact ${index + 1}`}><Trash2 className="h-3.5 w-3.5" /></button></div>
    </div>)}</div>
    {!facts.length && <p className="mb-4 rounded-xl bg-muted/40 p-4 text-sm leading-relaxed text-muted-foreground">Start with a surprising hook. Add a fact and it will appear in your preview.</p>}
    <button disabled={locked} onClick={onAdd} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-blue-400/40 px-3 py-3 text-sm font-medium text-blue-300 hover:bg-blue-400/10 disabled:opacity-40"><Plus className="h-4 w-4" />Add a fact</button>
  </section>;
}
