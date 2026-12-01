import { Check, Clapperboard, Moon, Sun, AlertCircle } from 'lucide-react';
import type { StudioSettings } from '../types';
export function StudioHeader({ storageError, uiTheme, onThemeChange }: { storageError: string | null; uiTheme: StudioSettings['uiTheme']; onThemeChange: () => void }) {
  return <header className="studio-app-header">
    <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-400/15 text-blue-300"><Clapperboard className="h-5 w-5" /></span><div><p className="font-display text-lg font-bold leading-tight">Couture<span className="text-blue-400">.</span></p><p className="text-[10px] font-medium tracking-[.17em] text-muted-foreground">SHORTS STUDIO</p></div></div>
    <p className="hidden text-sm text-muted-foreground sm:block">Your entire creative flow. One studio.</p>
    <div className="flex items-center gap-4"><span className="flex items-center gap-1.5 text-xs text-muted-foreground" role="status">{storageError ? <AlertCircle className="h-3.5 w-3.5 text-amber-400" /> : <Check className="h-3.5 w-3.5 text-emerald-400" />}<span className="hidden sm:inline">{storageError ? 'Save failed' : 'Saved on this browser'}</span></span><button onClick={onThemeChange} className="studio-icon-button" aria-label={uiTheme === 'dark' ? 'Use light workspace' : 'Use dark workspace'}>{uiTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</button></div>
  </header>;
}
