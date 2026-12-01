import { Pause, Play, Repeat, RotateCcw, SkipBack, SkipForward, StepBack, StepForward } from 'lucide-react';
import type { MediaPlayback } from '../hooks/useMediaPlayback';
import type { MediaPresentation } from '../types';
import { cn } from '@/lib/utils';
const formatTime = (time: number) => `${Math.floor(time / 60)}:${Math.floor(time % 60).toString().padStart(2, '0')}`;

export function VideoPlaybackControls({ playback, presentation, onChange, recordingPaused }: {
  playback: MediaPlayback; presentation: MediaPresentation;
  onChange: (patch: Partial<MediaPresentation>) => void; recordingPaused: boolean;
}) {
  const disabled = playback.loading || playback.error;
  return <div className="video-playback-controls" aria-label="Fact video playback controls">
    <div className="mb-2 flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-xs font-medium"><span className={cn('h-1.5 w-1.5 rounded-full', playback.playing ? 'bg-emerald-400' : 'bg-amber-400')} />{playback.loading ? 'Loading clip…' : playback.playing ? 'Clip playing' : 'Clip paused'}</span><span className="text-[11px] text-muted-foreground">Pause the clip. Keep explaining.</span></div>
    <div className="flex items-center gap-2"><button onClick={() => playback.skip(-5)} disabled={disabled} aria-label="Back 5 seconds" title="Back 5 seconds" className="studio-icon-button"><SkipBack className="h-4 w-4" /></button><button onClick={playback.toggle} disabled={disabled || recordingPaused} aria-label={playback.playing ? 'Pause clip' : 'Play clip'} className="clip-play-button">{playback.playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}<span className="hidden sm:inline">{playback.playing ? 'Pause clip' : 'Play clip'}</span></button><button onClick={() => playback.skip(5)} disabled={disabled} aria-label="Forward 5 seconds" title="Forward 5 seconds" className="studio-icon-button"><SkipForward className="h-4 w-4" /></button>
      <span className="ml-auto font-mono text-xs tabular-nums text-muted-foreground">{formatTime(playback.time)}{playback.duration ? ` / ${formatTime(playback.duration)}` : ''}</span>
      <button onClick={() => onChange({ loop: !presentation.loop })} aria-pressed={presentation.loop} aria-label="Loop clip" title="Loop clip" className={cn('studio-icon-button', presentation.loop && '!text-blue-300 bg-blue-400/10')}><Repeat className="h-4 w-4" /></button>
    </div>
    <input type="range" min={0} max={playback.duration || 1} step={.01} value={Math.min(playback.time, playback.duration || 1)} disabled={disabled || !playback.duration} onChange={e => playback.seek(Number(e.target.value))} aria-label="Clip timeline" aria-valuetext={`${formatTime(playback.time)} of ${formatTime(playback.duration)}`} className="mt-3 w-full accent-blue-400" />
    <div className="mt-1 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-1"><button disabled={disabled} onClick={playback.restart} aria-label="Restart clip" title="Restart clip" className="studio-icon-button !h-7 !w-7"><RotateCcw className="h-3.5 w-3.5" /></button><button disabled={disabled} onClick={() => playback.step(-1)} aria-label="Step back 1/30 second" title="Step back 1/30 second" className="studio-icon-button !h-7 !w-7"><StepBack className="h-3.5 w-3.5" /></button><button disabled={disabled} onClick={() => playback.step(1)} aria-label="Step forward 1/30 second" title="Step forward 1/30 second" className="studio-icon-button !h-7 !w-7"><StepForward className="h-3.5 w-3.5" /></button><span className="ml-1 text-[10px] text-muted-foreground">Fine seek</span></div><label className="flex items-center gap-2 text-xs text-muted-foreground">Speed<select value={presentation.playbackRate} onChange={e => onChange({ playbackRate: Number(e.target.value) })} className="studio-select !h-8 !w-20 !text-xs" aria-label="Clip playback speed">{[.25, .5, .75, 1, 1.25, 1.5, 2].map(rate => <option key={rate} value={rate}>{rate}×</option>)}</select></label></div>
    {recordingPaused && <p className="mt-2 text-xs text-amber-400">Resume recording to play the clip. Your chosen pause state is kept.</p>}
    {playback.notice && <p className="mt-2 text-xs text-muted-foreground" role="status">{playback.notice}</p>}
    <p className="mt-2 text-[11px] text-muted-foreground"><kbd>V</kbd> play / pause clip · Recording continues while the clip is paused.</p>
  </div>;
}
