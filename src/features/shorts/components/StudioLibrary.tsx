import { useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { FactLineup } from './FactLineup';
import { MediaFramingControls } from './MediaFramingControls';
import { CreditCopy } from './CreditCopy';
import { factCredit } from '../lib/postCredits';
import { RecordingLibrary } from './RecordingLibrary';
import { LibraryTools } from './LibraryTools';
import { cn } from '@/lib/utils';
import type { Fact, FactMedia, MediaPresentation } from '../types';
import type { SavedRecording } from '../hooks/useStageRecorder';

interface Props {
  fact?: Fact; asset?: FactMedia; framing: MediaPresentation; reframe: boolean;
  visualVisible: boolean; clipSize: { width: number; height: number } | null; locked: boolean; recordings: SavedRecording[];
  onDeleteRecording: (id: string) => Promise<boolean>; deletingRecording: string | null;
  onFraming: (patch: Partial<MediaPresentation>) => void; onReframe: () => void;
  onSelect: (id: string) => void; onEdit: (fact: Fact | null) => void;
  onAdd: () => void; onClose: () => void;
}

export function StudioLibrary(props: Props) {
  const [tab, setTab] = useState<'lineup' | 'frame' | 'takes'>('lineup');
  const { fact, locked } = props;
  return <aside id="studio-library" aria-label="Lineup and recordings" className="studio-rundown">
    <button onClick={props.onClose} className="panel-close studio-icon-button" aria-label="Close lineup and takes"><X className="h-4 w-4" /></button>
    <div className="studio-tab-bar" role="tablist" aria-label="Library controls">
      {(['lineup', 'frame', 'takes'] as const).map(id => <button key={id} id={`library-tab-${id}`} role="tab" aria-selected={tab === id} aria-controls={`library-panel-${id}`} onClick={() => setTab(id)} className={cn('studio-tab', tab === id && 'is-active')}>
        {id === 'lineup' ? 'Lineup' : id === 'frame' ? 'Frame' : `Takes (${props.recordings.length})`}
      </button>)}
    </div>
    <div className="studio-library-scroll" role="tabpanel" id={`library-panel-${tab}`} aria-labelledby={`library-tab-${tab}`}>
      {tab === 'frame' && (props.asset ? <MediaFramingControls asset={props.asset} presentation={props.framing} onChange={props.onFraming} dragging={props.reframe} onDragToggle={props.onReframe} visible={props.visualVisible} clipSize={props.clipSize} /> : <div className="studio-panel text-sm text-muted-foreground">Add an image or video to your fact to adjust its framing.</div>)}
      {tab === 'lineup' && <>
        <FactLineup activeId={fact?.id} onSelect={props.onSelect} onEdit={props.onEdit} onAdd={props.onAdd} locked={locked} />
        {fact && <section className="studio-panel"><div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold">Presenter notes</h2><button disabled={locked} onClick={() => props.onEdit(fact)} aria-label="Edit presenter notes" className="studio-icon-button !h-6 !w-6"><Pencil className="h-3.5 w-3.5" /></button></div><p className="max-h-40 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{fact.notes || 'Add private talking points in the fact editor. Your on-screen explanation stays separate.'}</p>{fact.source && <p className="mt-3 break-words border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground"><span className="font-medium text-foreground">Source: </span>{fact.source}</p>}<CreditCopy credits={[factCredit(fact)]} label="Credit for your post description" /><p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground"><Check className="h-3.5 w-3.5 text-emerald-400" />Only for you. Never recorded.</p></section>}
        <LibraryTools locked={locked} />
      </>}
      {tab === 'takes' && <RecordingLibrary recordings={props.recordings} onDelete={props.onDeleteRecording} locked={locked} deletingRecording={props.deletingRecording} />}
    </div>
  </aside>;
}
