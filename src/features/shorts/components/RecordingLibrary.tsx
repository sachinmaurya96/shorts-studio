import { useState } from 'react';
import { Download, Film, Play, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useMediaUrl } from '@/hooks/useMediaUrl';
import type { SavedRecording } from '../hooks/useStageRecorder';
import { CreditCopy } from './CreditCopy';

function RecordingCard({ recording, onDelete, disabled }: { recording: SavedRecording; onDelete: () => void; disabled: boolean }) {
  const { url, error } = useMediaUrl(recording.url);
  const [preview, setPreview] = useState(false);
  return <div className="rounded-xl border border-border bg-background/40 p-3">
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-300"><Film className="h-5 w-5" /></div>
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{new Date(recording.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
        <p className="mt-1 text-xs text-muted-foreground">{recording.seconds}s · {(recording.size / 1024 / 1024).toFixed(1)} MB · {recording.name.endsWith('mp4') ? 'MP4' : 'WebM'}</p></div>
      <button aria-label="Preview recording" disabled={!url} onClick={() => setPreview(!preview)} className="studio-icon-button"><Play className="h-4 w-4" /></button>
      {url && <a href={url} download={recording.name} aria-label="Download recording" className="studio-icon-button"><Download className="h-4 w-4" /></a>}
    </div>
    <div className="mt-2 flex justify-end"><button onClick={onDelete} disabled={disabled} aria-label="Delete recording" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-red-400 hover:bg-red-500/10 disabled:opacity-40"><Trash2 className="h-3.5 w-3.5" />Delete</button></div>
    <CreditCopy credits={recording.credits} label="Credit for this video's description" />
    {error && <p className="mt-2 text-sm text-red-300" role="alert">This recording is no longer available in browser storage.</p>}
    {preview && url && <video src={url} controls playsInline className="mx-auto mt-3 max-h-80 rounded-lg" />}
  </div>;
}
export function RecordingLibrary({ recordings, onDelete, locked, deletingRecording }: {
  recordings: SavedRecording[]; onDelete: (id: string) => Promise<boolean>;
  locked: boolean; deletingRecording: string | null;
}) {
  const [toDelete, setToDelete] = useState<SavedRecording | null>(null);
  return <section className="studio-panel">
    <div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold">Your recordings</h2><span className="text-xs text-muted-foreground">{recordings.length} saved</span></div>
    {recordings.length ? <div className="space-y-2">{recordings.map(recording => <RecordingCard key={recording.id} recording={recording} onDelete={() => setToDelete(recording)} disabled={locked || deletingRecording !== null} />)}</div>
      : <div className="rounded-xl border border-dashed border-border p-5 text-center"><Film className="mx-auto mb-2 h-6 w-6 text-muted-foreground" /><p className="text-sm text-muted-foreground">Your next Short starts here.</p><p className="mt-1 text-xs text-muted-foreground">Record a take to preview and download it.</p></div>}
    <AlertDialog open={toDelete !== null} onOpenChange={open => { if (!open && deletingRecording === null) setToDelete(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>Delete this recording?</AlertDialogTitle><AlertDialogDescription>This permanently removes the saved video from this browser. Videos you already downloaded are kept.</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deletingRecording !== null}>Cancel</AlertDialogCancel>
          <AlertDialogAction disabled={locked || deletingRecording !== null} className="bg-red-500 text-white hover:bg-red-600" onClick={async event => {
            event.preventDefault();
            if (toDelete && await onDelete(toDelete.id)) setToDelete(null);
          }}>{deletingRecording !== null ? 'Deleting…' : 'Delete video'}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>;
}
