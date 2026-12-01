import { Circle, Pause, Play, Square, Mic, MicOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { RecorderStatus } from '../hooks/useStageRecorder';
const timeLabel = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
interface Props { status: RecorderStatus; seconds: number; countdown: number | null; disabled: boolean; microphone: boolean; onMicrophone: () => void; microphoneLocked: boolean; onStart: () => void; onStop: () => void; onPause: () => void; onResume: () => void; }
export function RecordingControls({ status, seconds, countdown, disabled, microphone, onMicrophone, microphoneLocked, onStart, onStop, onPause, onResume }: Props) {
  const recording = status === 'recording' || status === 'paused';
  return <div className="recording-dock">
    <div className="min-w-[80px]"><p className="font-mono text-lg font-semibold tabular-nums">{timeLabel(seconds)}</p><p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">{microphone ? <Mic className="h-3 w-3" /> : <MicOff className="h-3 w-3" />}{status === 'idle' ? 'Ready for a take' : status === 'starting' ? 'Preparing…' : status === 'saving' ? 'Saving take…' : status === 'paused' ? 'On pause' : 'You’re on'}</p></div>
    <button aria-label={microphone ? 'Mute microphone' : 'Enable microphone'} aria-pressed={microphone} onClick={onMicrophone} disabled={microphoneLocked || countdown !== null || (status !== 'idle' && !recording)} className="studio-icon-button" title={microphone ? 'Mute microphone' : 'Enable microphone'}>{microphone ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}</button>
    {recording ? <div className="flex gap-2"><Button variant="outline" size="icon" aria-label={status === 'paused' ? 'Resume recording' : 'Pause recording'} onClick={status === 'paused' ? onResume : onPause}>{status === 'paused' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}</Button><Button onClick={onStop} className="gap-2 bg-red-500 text-white hover:bg-red-600"><Square className="h-3.5 w-3.5 fill-current" />Stop & save</Button></div>
      : <Button onClick={onStart} disabled={disabled || status !== 'idle' || countdown !== null} className="gap-2 rounded-xl bg-red-500 px-5 text-white hover:bg-red-600"><Circle className="h-4 w-4 fill-current" />{countdown !== null ? 'Get ready…' : status === 'starting' ? 'Preparing…' : status === 'saving' ? 'Saving…' : 'Record Short'}</Button>}
  </div>;
}
