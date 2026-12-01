import { useRef, useState } from 'react';
import { Download, Upload, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { exportFacts, importFacts } from '../lib/backup';
import { useFacts } from '../state/facts-context';
export function LibraryTools({ locked }: { locked: boolean }) {
  const { facts, mergeFacts } = useFacts();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return <section className="studio-panel"><h2 className="text-sm font-semibold">Keep your ideas close</h2><p className="mt-2 text-xs leading-relaxed text-muted-foreground">Back up your facts, notes, and uploaded visuals in one file. Recordings download separately.</p><div className="mt-4 grid grid-cols-2 gap-2"><button disabled={locked || busy || !facts.length} onClick={async () => { setBusy(true); try { await exportFacts(facts); toast.success('Fact library backup downloaded.'); } catch { toast.error('A visual could not be read. Re-upload missing media before exporting.'); } finally { setBusy(false); } }} className="library-tool-button">{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}Export facts</button><button disabled={locked || busy} onClick={() => input.current?.click()} className="library-tool-button"><Upload className="h-3.5 w-3.5" />Import facts</button></div><input ref={input} type="file" accept=".json,application/json" className="hidden" aria-label="Import fact library backup" onChange={async e => { const file = e.target.files?.[0]; if (!file) return; setBusy(true); try { const imported = await importFacts(file); const count = imported.filter(fact => !facts.some(existing => existing.id === fact.id)).length; mergeFacts(imported); toast.success(`${count} ${count === 1 ? 'fact' : 'facts'} added. Existing facts were kept.`); } catch (error) { toast.error(error instanceof Error ? error.message : 'Could not import this backup.'); } finally { setBusy(false); if (input.current) input.current.value = ''; } }} /></section>;
}
