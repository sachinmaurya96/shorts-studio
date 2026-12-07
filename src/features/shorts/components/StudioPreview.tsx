import { useState, type RefObject, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Move, PanelLeftClose, PanelLeftOpen, Pencil, Plus, RotateCcw, Video, Camera, CameraOff } from 'lucide-react';
import type { Fact, StudioSettings, MediaPresentation } from '../types';
import type { useStageRecorder } from '../hooks/useStageRecorder';
import { ShortsFactsLayout } from './ShortsFactsLayout';
import { DrawingCanvas, type DrawingTool, type PenColor } from './DrawingCanvas';
import { DrawingToolbar } from './DrawingToolbar';
import { RecordingControls } from './RecordingControls';
import { outputFormat, outputFormats } from '../lib/outputFormats';
import { mediaRegion } from '../lib/layoutGeometry';
import { sourceSize } from '../lib/canvas';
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
  cameraActive: boolean; cameraStarting: boolean; onCameraToggle: () => void; muted: boolean; onMute: () => void;
  onClear: () => void; onSettings: (patch: Partial<StudioSettings>) => void;
}
export function StudioPreview(props: Props) {
  const { fact, index, total, settings, recorder, countdown } = props;
  const [drawing, setDrawing] = useState(false);
  const [penColor, setPenColor] = useState<PenColor>('yellow');
  const [tool, setTool] = useState<DrawingTool>('pen');
  const [guides, setGuides] = useState(false);
  const recording = recorder.status === 'recording' || recorder.status === 'paused';
  const locked = recorder.status !== 'idle' || countdown !== null || recorder.deletingRecording !== null;
  const format = outputFormat(settings.outputFormat);
  const canMoveVisual = !!fact?.media.items[props.mediaIndex] && settings.layout !== 'camera';
  return <section className="studio-preview-panel">
    <div className="preview-status"><span className="flex items-center gap-2 text-[10px] font-medium text-muted-foreground"><span className={cn('h-2 w-2 rounded-full', recording ? 'animate-pulse bg-red-400' : 'bg-emerald-400')} />{recorder.status === 'recording' ? 'RECORDING' : recorder.status === 'paused' ? 'PAUSED' : 'PREVIEW'} · {format.width} × {format.height}</span><button aria-label={settings.previewFocus ? "Show studio sidebars" : "Focus on preview"} title={settings.previewFocus ? "Show sidebars" : "Expand preview workspace"} aria-pressed={settings.previewFocus} onClick={() => props.onSettings({ previewFocus: !settings.previewFocus })} className="studio-icon-button !h-7 !w-7">{settings.previewFocus ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}</button></div>
    <div className="preview-tools">
      <select aria-label="Post format" title={locked ? 'Stop recording to change format' : 'Post format'} disabled={locked} value={settings.outputFormat} onChange={event => { props.onClear(); props.onSettings({ outputFormat: event.target.value as StudioSettings['outputFormat'] }); }} className="studio-select format-select">{Object.entries(outputFormats).map(([id, item]) => <option key={id} value={id}>{item.ratio} · {item.label}</option>)}</select>
      <select aria-label="Camera layout" value={settings.layout} onChange={event => props.onSettings({ layout: event.target.value as StudioSettings['layout'] })} className="studio-select layout-select"><option value="split">Split screen</option><option value="camera">Full camera</option><option value="pip">Picture in picture</option><option value="post">Social post</option></select>
      <button aria-label={props.cameraActive ? 'Turn camera off' : 'Turn camera on'} aria-pressed={props.cameraActive} disabled={props.cameraStarting} onClick={props.onCameraToggle} className="studio-icon-button">{props.cameraActive ? <Camera className="h-4 w-4" /> : <CameraOff className="h-4 w-4" />}</button>
      {canMoveVisual && <button aria-pressed={props.reframe} aria-label="Move visual" title="Drag visual to reposition; double-click to center" onClick={() => { setDrawing(false); props.onReframe(!props.reframe); }} className={cn('studio-icon-button', props.reframe && '!text-blue-300 bg-blue-400/10')}><Move className="h-4 w-4" /></button>}
    </div>
    <div className="preview-stage-space" style={{ '--stage-ratio': format.width / format.height } as CSSProperties}>
    <div ref={props.stageRef} className="shorts-stage">
      {fact ? <ShortsFactsLayout fact={fact} currentIndex={index} totalItems={total} settings={settings} stream={props.stream} processedCamera={props.processedCamera} media={props.playback.element} mediaError={props.playback.error} framing={props.framing} />
        : <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center"><Video className="h-12 w-12 text-blue-300" /><h2 className="text-xl font-semibold text-white">Your next great Short starts with one fact.</h2><p className="text-sm leading-relaxed text-slate-400">Add a hook, bring a visual, and make it yours.</p><button onClick={props.onAdd} className="mt-2 flex items-center gap-2 rounded-xl bg-blue-400 px-4 py-3 text-sm font-semibold text-slate-950"><Plus className="h-4 w-4" />Add your first fact</button></div>}
      <DrawingCanvas isActive={drawing && !props.reframe} penColor={penColor} tool={tool} />
      {fact && <DrawingToolbar isDrawing={drawing && !props.reframe} penColor={penColor} activeTool={tool} onToggleDrawing={() => { props.onReframe(false); setDrawing(props.reframe ? true : !drawing); }} onColorChange={setPenColor} onToolChange={setTool} onClear={props.onClear} />}
      {props.reframe && canMoveVisual && <MediaReframeOverlay key={`${fact?.id}:${props.mediaIndex}:${settings.layout}`} element={props.playback.element} presentation={props.framing} onChange={props.onFraming} region={mediaRegion(settings, props.playback.element ? sourceSize(props.playback.element) : null, props.framing)} />}
      {guides && <div className="safe-area-guides" aria-hidden><span>Keep key details inside this area</span></div>}
      {countdown !== null && <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/60"><span className="text-8xl font-bold text-white">{countdown}</span><button className="absolute bottom-8 rounded-lg bg-white/10 px-4 py-2 text-sm text-white" onClick={props.onCancelCountdown}>Cancel</button></div>}

    </div>
    </div>
    <div className="preview-transport">
    <div className="preview-navigation flex w-full items-center justify-between gap-2"><div className="flex items-center gap-1"><button aria-label="Previous fact" disabled={index === 0 || !total} onClick={() => props.onGoTo(index - 1)} className="studio-icon-button"><ChevronLeft className="h-4 w-4" /></button><span className="px-2 text-xs tabular-nums text-muted-foreground">{total ? index + 1 : 0} / {total}</span><button aria-label="Next fact" disabled={index >= total - 1} onClick={() => props.onGoTo(index + 1)} className="studio-icon-button"><ChevronRight className="h-4 w-4" /></button></div><div className="flex items-center gap-1"><button onClick={props.onEdit} disabled={!fact || locked} aria-label="Edit current fact" className="studio-icon-button"><Pencil className="h-4 w-4" /></button><button onClick={() => props.onGoTo(0)} disabled={!total} aria-label="Restart facts" className="studio-icon-button"><RotateCcw className="h-4 w-4" /></button><button onClick={props.onFullscreen} aria-label="Fullscreen preview" className="studio-icon-button"><Maximize2 className="h-4 w-4" /></button></div></div>
    {(fact?.media.items.length || 0) > 1 && <label className="flex items-center gap-2 text-xs text-muted-foreground">Visual<select aria-label="Current visual" className="studio-select !h-8" value={props.mediaIndex} onChange={event => props.onMedia(Number(event.target.value))}>{fact!.media.items.map((asset, mediaIndex) => <option key={`${asset.url}-${mediaIndex}`} value={mediaIndex}>{mediaIndex + 1} · {asset.name || asset.type}</option>)}</select></label>}
    {fact?.media.items[props.mediaIndex]?.type === 'video' && <VideoPlaybackControls playback={props.playback} presentation={props.framing} onChange={props.onFraming} recordingPaused={recorder.status === 'paused'} />}
    <RecordingControls status={recorder.status} seconds={recorder.seconds} countdown={countdown} disabled={!fact || recorder.deletingRecording !== null} microphoneLocked={recording && !settings.microphone} microphone={settings.microphone && !props.muted} onMicrophone={() => { if (recording) props.onMute(); else props.onSettings({ microphone: !settings.microphone }); }} onStart={props.onStart} onStop={recorder.stop} onPause={recorder.pause} onResume={recorder.resume} />
    {recorder.error && <p role="alert" className="mt-3 w-full rounded-lg border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-400">{recorder.error}</p>}
    <div className="preview-guides flex w-full items-center justify-between text-[10px] text-muted-foreground"><span>Only the stage is recorded.</span><label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={guides} onChange={e => setGuides(e.target.checked)} className="accent-blue-400" />Safe-area guides</label></div>
    </div>
  </section>;
}
