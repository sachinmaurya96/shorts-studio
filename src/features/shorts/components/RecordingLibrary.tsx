import { useState } from 'react';
import { Download, Film, Play } from 'lucide-react';
import { useMediaUrl } from '@/hooks/useMediaUrl';
import type { SavedRecording } from '../hooks/useStageRecorder';

function RecordingCard({ recording }: { recording: SavedRecording }) {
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
    {error && <p className="mt-2 text-sm text-red-300" role="alert">This recording is no longer available in browser storage.</p>}
    {preview && url && <video src={url} controls playsInline className="mx-auto mt-3 max-h-80 rounded-lg" />}
  </div>;
}
export function RecordingLibrary({ recordings }: { recordings: SavedRecording[] }) {
  return <section className="studio-panel">
    <div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold">Your recordings</h2><span className="text-xs text-muted-foreground">{recordings.length} saved</span></div>
    {recordings.length ? <div className="max-h-80 space-y-2 overflow-y-auto">{recordings.map(recording => <RecordingCard key={recording.id} recording={recording} />)}</div>
      : <div className="rounded-xl border border-dashed border-border p-5 text-center"><Film className="mx-auto mb-2 h-6 w-6 text-muted-foreground" /><p className="text-sm text-muted-foreground">Your next Short starts here.</p><p className="mt-1 text-xs text-muted-foreground">Record a take to preview and download it.</p></div>}
  </section>;
}
