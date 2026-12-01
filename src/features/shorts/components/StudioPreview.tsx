import { useState, type RefObject } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Move, PanelLeftClose, PanelLeftOpen, Pencil, Plus, RotateCcw, Smartphone, Video } from 'lucide-react';
import type { Fact, StudioSettings, MediaPresentation } from '../types';
import type { useStageRecorder } from '../hooks/useStageRecorder';
import { ShortsFactsLayout } from './ShortsFactsLayout';
import { DrawingCanvas, type DrawingTool, type PenColor } from './DrawingCanvas';
import { DrawingToolbar } from './DrawingToolbar';
import { RecordingControls } from './RecordingControls';
import { LayoutPicker } from './LayoutPicker';
import type { MediaPlayback } from '../hooks/useMediaPlayback';
import { VideoPlaybackControls } from './VideoPlaybackControls';
import { MediaReframeOverlay } from './MediaReframeOverlay';
import { cn } from '@/lib/utils';

interface Props {
  fact?: Fact; index: number; total: number; settings: StudioSettings; stream: MediaStream | null;
  processedCamera: RefObject<HTMLCanvasElement | null>; stageRef: RefObject<HTMLDivElement>;
  recorder: ReturnType<typeof useStageRecorder>; countdown: number | null; mediaIndex: number;
  onGoTo: (index: number) => void; onMedia: (index: number) => void; onFullscreen: () => void;
  onStart: () => void; onCancelCountdown: () => void; onEdit: () => void; onAdd: () => void;
  playback: MediaPlayback; framing: MediaPresentation; reframe: boolean; onReframe: (value: boolean) => void; onFraming: (patch: Partial<MediaPresentation>) => void;
  onClear: () => void; onSettings: (patch: Partial<StudioSettings>) => void;
}
export function StudioPreview(props: Props) {
  const { fact, index, total, settings, recorder, countdown } = props;
  const [drawing, setDrawing] = useState(false);
  const [penColor, setPenColor] = useState<PenColor>('yellow');
  const [tool, setTool] = useState<DrawingTool>('pen');
  const [guides, setGuides] = useState(false);
  const recording = recorder.status === 'recording' || recorder.status === 'paused';
  const locked = recorder.status !== 'idle' || countdown !== null;
  const canMoveVisual = !!fact?.media.items[props.mediaIndex] && settings.layout !== 'camera';
  return <section className="studio-preview-panel">
    <div className="mb-4 flex w-full items-center justify-between px-1"><span className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><span className={cn('h-2 w-2 rounded-full', recording ? 'animate-pulse bg-red-400' : 'bg-emerald-400')} />{recorder.status === 'recording' ? 'RECORDING' : recorder.status === 'paused' ? 'PAUSED' : 'YOUR PREVIEW'}</span><div className="flex items-center gap-2"><span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Smartphone className="h-3.5 w-3.5" />9:16 · 1080p</span><button aria-label={settings.previewFocus ? "Show studio sidebars" : "Focus on preview"} title={settings.previewFocus ? "Show sidebars" : "Expand preview workspace"} aria-pressed={settings.previewFocus} onClick={() => props.onSettings({ previewFocus: !settings.previewFocus })} className="studio-icon-button !h-7 !w-7">{settings.previewFocus ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}</button></div></div>
    <div className="mb-4 w-full sm:hidden"><LayoutPicker compact value={settings.layout} onChange={layout => props.onSettings({ layout })} /></div>
    {canMoveVisual && <div className="mb-3 flex w-full flex-wrap items-center justify-center gap-x-3 gap-y-2"><button aria-pressed={props.reframe} onClick={() => { setDrawing(false); props.onReframe(!props.reframe); }} className={cn('inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium', props.reframe ? 'border-blue-400/60 bg-blue-400/10 text-blue-300' : 'border-border text-muted-foreground')}><Move className="h-3.5 w-3.5" />Move visual</button><span className="text-center text-xs text-muted-foreground">{props.reframe ? 'Click, hold & drag with your touchpad · Double-click to center' : 'Turn on to move the image directly in your preview'}</span></div>}
    <div ref={props.stageRef} className="shorts-stage">
      {fact ? <ShortsFactsLayout fact={fact} currentIndex={index} totalItems={total} settings={settings} stream={props.stream} processedCamera={props.processedCamera} media={props.playback.element} mediaError={props.playback.error} framing={props.framing} />
        : <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center"><Video className="h-12 w-12 text-blue-300" /><h2 className="text-xl font-semibold text-white">Your next great Short starts with one fact.</h2><p className="text-sm leading-relaxed text-slate-400">Add a hook, bring a visual, and make it yours.</p><button onClick={props.onAdd} className="mt-2 flex items-center gap-2 rounded-xl bg-blue-400 px-4 py-3 text-sm font-semibold text-slate-950"><Plus className="h-4 w-4" />Add your first fact</button></div>}
      <DrawingCanvas isActive={drawing && !props.reframe} penColor={penColor} tool={tool} />
      {fact && <DrawingToolbar isDrawing={drawing && !props.reframe} penColor={penColor} activeTool={tool} onToggleDrawing={() => { props.onReframe(false); setDrawing(props.reframe ? true : !drawing); }} onColorChange={setPenColor} onToolChange={setTool} onClear={props.onClear} />}
      {props.reframe && canMoveVisual && <MediaReframeOverlay key={`${fact?.id}:${props.mediaIndex}:${settings.layout}`} element={props.playback.element} presentation={props.framing} onChange={props.onFraming} splitRatio={settings.layout === 'split' ? settings.splitRatio : 1} />}
      {guides && <div className="safe-area-guides" aria-hidden><span>Keep key details inside this area</span></div>}
      {countdown !== null && <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/60"><span className="text-8xl font-bold text-white">{countdown}</span><button className="absolute bottom-8 rounded-lg bg-white/10 px-4 py-2 text-sm text-white" onClick={props.onCancelCountdown}>Cancel</button></div>}
      <div className="fullscreen-controls"><button onClick={() => props.onSettings({ layout: 'split' })}>1 · Split</button><button onClick={() => props.onSettings({ layout: 'camera' })}>2 · Camera</button><button onClick={() => props.onSettings({ layout: 'pip' })}>3 · PiP</button><button onClick={() => props.onGoTo(index - 1)}>Previous</button><button onClick={() => props.onGoTo(index + 1)}>Next</button>{recording ? <><button onClick={recorder.status === 'paused' ? recorder.resume : recorder.pause}>{recorder.status === 'paused' ? 'Resume' : 'Pause'}</button><button onClick={recorder.stop}>Stop & save</button></> : <button disabled={locked || !fact} onClick={props.onStart}>Record</button>}<button onClick={props.onFullscreen}>Exit fullscreen</button></div>
    </div>
    <div className="mt-4 flex w-full items-center justify-between gap-2"><div className="flex items-center gap-1"><button aria-label="Previous fact" disabled={index === 0 || !total} onClick={() => props.onGoTo(index - 1)} className="studio-icon-button"><ChevronLeft className="h-4 w-4" /></button><span className="px-2 text-xs tabular-nums text-muted-foreground">{total ? index + 1 : 0} / {total}</span><button aria-label="Next fact" disabled={index >= total - 1} onClick={() => props.onGoTo(index + 1)} className="studio-icon-button"><ChevronRight className="h-4 w-4" /></button></div><div className="flex items-center gap-1"><button onClick={props.onEdit} disabled={!fact || locked} aria-label="Edit current fact" className="studio-icon-button"><Pencil className="h-4 w-4" /></button><button onClick={() => props.onGoTo(0)} disabled={!total} aria-label="Restart facts" className="studio-icon-button"><RotateCcw className="h-4 w-4" /></button><button onClick={props.onFullscreen} aria-label="Fullscreen preview" className="studio-icon-button"><Maximize2 className="h-4 w-4" /></button></div></div>
    {(fact?.media.items.length || 0) > 1 && <div className="mt-2 flex flex-wrap items-center justify-center gap-2">{fact!.media.items.map((asset, mediaIndex) => <button key={`${asset.url}-${mediaIndex}`} onClick={() => props.onMedia(mediaIndex)} aria-pressed={props.mediaIndex === mediaIndex} className={cn('rounded-md border px-3 py-1.5 text-xs', props.mediaIndex === mediaIndex ? 'border-blue-400 text-blue-300' : 'border-border text-muted-foreground')}>Visual {mediaIndex + 1}</button>)}</div>}
    {fact?.media.items[props.mediaIndex]?.type === 'video' && <VideoPlaybackControls playback={props.playback} presentation={props.framing} onChange={props.onFraming} recordingPaused={recorder.status === 'paused'} />}
    <RecordingControls status={recorder.status} seconds={recorder.seconds} countdown={countdown} disabled={!fact} microphone={settings.microphone} onStart={props.onStart} onStop={recorder.stop} onPause={recorder.pause} onResume={recorder.resume} />
    {recorder.error && <p role="alert" className="mt-3 w-full rounded-lg border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-400">{recorder.error}</p>}
    <div className="mt-4 flex w-full flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground"><span>Only your vertical stage is recorded.</span><label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={guides} onChange={e => setGuides(e.target.checked)} className="accent-blue-400" />Safe-area guides</label></div>
  </section>;
}
