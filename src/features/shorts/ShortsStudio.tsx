import './studio.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Palette, Plus, SlidersHorizontal, Camera, Sun, Moon, X, Library, Link2, Maximize2, Square } from 'lucide-react';
import { toast } from 'sonner';
import { useFacts } from './state/facts-context';
import { useCamera } from './hooks/useCamera';
import { useStudioSettings } from './hooks/useStudioSettings';
import { useStageRecorder } from './hooks/useStageRecorder';
import { useCameraBackground } from './hooks/useCameraBackground';
import { useMediaPlayback } from './hooks/useMediaPlayback';
import { useClipSound } from './hooks/useClipSound';
import { mediaPresentation } from './lib/mediaPresentation';
import { postClipSize } from './lib/layoutGeometry';
import { sourceSize } from './lib/canvas';
import { recordingFormats, recordingQualities, recordingType } from './lib/recordingFormats';
import { factCredit, type PostCredit } from './lib/postCredits';
import { StudioLibrary } from './components/StudioLibrary';
import { useStudioHotkeys } from './hooks/useStudioHotkeys';
import { StudioPreview } from './components/StudioPreview';
import { FactEditor } from './components/FactEditor';
import { LayoutPicker } from './components/LayoutPicker';
import { AppearancePanel } from './components/AppearancePanel';
import { CameraPanel } from './components/CameraPanel';
import { SettingRange, SettingToggle } from './components/SettingControls';
import type { CameraLayout, Fact, StudioSettings, MediaPresentation } from './types';
import { cn } from '@/lib/utils';

export default function ShortsStudio() {
  const { facts, storageError, updateMedia } = useFacts();
  const { settings, setSettings } = useStudioSettings();
  const idIndex = facts.findIndex(fact => fact.id === settings.activeFactId);
  const currentIndex = idIndex >= 0 ? idIndex : Math.max(0, Math.min(settings.currentIndex, facts.length - 1));
  const currentFact = facts[currentIndex];
  const stageRef = useRef<HTMLDivElement>(null);
  const camera = useCamera();
  const recorder = useStageRecorder(stageRef);
  const background = useCameraBackground(camera.stream, settings);
  useEffect(() => { document.documentElement.dataset.uiTheme = settings.uiTheme; }, [settings.uiTheme]);
  const [tab, setTab] = useState<'scene' | 'style' | 'camera'>('scene');
  const [mediaIndex, setMediaIndex] = useState(0);
  const [openPanel, setOpenPanel] = useState<'controls' | 'library' | null>(null);
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpenPanel(null); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, []);
  const [reframe, setReframe] = useState(true);
  const activeMediaIndex = Math.min(mediaIndex, Math.max(0, (currentFact?.media.items.length || 1) - 1));
  const activeAsset = currentFact?.media.items[activeMediaIndex];
  const framing = mediaPresentation(activeAsset, settings.mediaFit);
  const playback = useMediaPlayback(activeAsset, activeAsset ? `${currentFact.id}:${activeMediaIndex}:${activeAsset.url}` : '', recorder.status === 'paused', framing);
  useClipSound(playback.element, framing.volume);
  const clipSize = settings.layout === 'post' && settings.postStyle === 'framed' && playback.element ? postClipSize(...sourceSize(playback.element), framing, settings) : null;
  const patchFraming = useCallback((patch: Partial<MediaPresentation>) => { if (currentFact && activeAsset) updateMedia(currentFact.id, activeMediaIndex, patch); }, [currentFact, activeAsset, activeMediaIndex, updateMedia]);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [muted, setMuted] = useState(false);
  const [editor, setEditor] = useState<{ fact: Fact | null; fromPost?: boolean } | null>(null);
  const countTimer = useRef<ReturnType<typeof setInterval>>();
  const locked = recorder.status !== 'idle' || countdown !== null || recorder.deletingRecording !== null;
  const recording = recorder.status === 'recording' || recorder.status === 'paused';

  const patchSettings = useCallback((patch: Partial<StudioSettings>) => setSettings(prev => ({ ...prev, ...patch })), [setSettings]);
  const changeLayout = useCallback((layout: CameraLayout) => patchSettings({ layout }), [patchSettings]);
  const clearDrawing = useCallback(() => {
    const canvas = stageRef.current?.querySelector<HTMLCanvasElement>('[data-drawing-canvas]');
    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
  }, []);
  const goTo = useCallback((index: number) => {
    const next = Math.max(0, Math.min(index, facts.length - 1));
    patchSettings({ currentIndex: next, activeFactId: facts[next]?.id || null });
    setMediaIndex(0); setReframe(true); clearDrawing();
  }, [facts, patchSettings, clearDrawing]);
  const selectFact = useCallback((id: string) => {
    patchSettings({ activeFactId: id }); setMediaIndex(0); setReframe(true); clearDrawing();
  }, [patchSettings, clearDrawing]);
  const fullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stageRef.current?.closest<HTMLElement>('.studio-preview-panel')?.requestFullscreen?.().catch(() => toast.error('Fullscreen is unavailable in this browser.'));
  }, []);
  const start = recorder.start;
  // Every creator whose post appears during a take is credited on the saved take, keyed by link.
  const takeCredits = useRef(new Map<string, PostCredit>());
  useEffect(() => {
    if (recorder.status === 'starting') takeCredits.current = new Map();
    const credit = currentFact && (recorder.status === 'recording' || recorder.status === 'paused') ? factCredit(currentFact) : null;
    if (credit) takeCredits.current.set(credit.url, credit);
  }, [recorder.status, currentFact]);
  const startRecording = useCallback(() => {
    if (locked || !currentFact) return;
    setMuted(false);
    const output = { format: settings.recordingFormat, quality: settings.recordingQuality };
    const credits = () => [...takeCredits.current.values()];
    if (!settings.countIn) { void start(settings.microphone, output, credits); return; }
    let remaining = 3; setCountdown(remaining);
    countTimer.current = setInterval(() => {
      remaining -= 1;
      if (!remaining) { clearInterval(countTimer.current); setCountdown(null); void start(settings.microphone, output, credits); }
      else setCountdown(remaining);
    }, 1000);
  }, [locked, currentFact, settings.countIn, settings.microphone, settings.recordingFormat, settings.recordingQuality, start]);
  useEffect(() => () => clearInterval(countTimer.current), []);
  const changeMedia = (direction: number) => {
    const count = currentFact?.media.items.length || 0;
    if (count) { setMediaIndex(prev => (prev + direction + count) % count); clearDrawing(); }
  };
  useStudioHotkeys({ onLayout: changeLayout, onPrevious: () => goTo(currentIndex - 1), onNext: () => goTo(currentIndex + 1), onPreviousMedia: () => changeMedia(-1), onNextMedia: () => changeMedia(1), onRecord: () => { if (recording) recorder.stop(); else startRecording(); }, onPause: () => { if (recorder.status === 'recording') recorder.pause(); else if (recorder.status === 'paused') recorder.resume(); }, onFullscreen: fullscreen, onVideoToggle: () => { if (activeAsset?.type === 'video') playback.toggle(); } });
  const openEditor = (fact: Fact | null, fromPost = false) => { if (!locked) setEditor({ fact, fromPost }); };

  return <div className="studio-workspace bg-background text-foreground" data-ui-theme={settings.uiTheme}>
    <main className="studio-main">
      <div className="studio-tools" aria-label="Workspace tools">
        <button aria-expanded={openPanel === 'controls'} aria-controls="studio-controls" onClick={() => setOpenPanel(openPanel === 'controls' ? null : 'controls')} className={cn('workspace-panel-toggle controls-toggle', openPanel === 'controls' && 'is-active')}><SlidersHorizontal className="h-4 w-4" />Controls</button>
        <button aria-expanded={openPanel === 'library'} aria-controls="studio-library" onClick={() => setOpenPanel(openPanel === 'library' ? null : 'library')} className={cn('workspace-panel-toggle library-toggle', openPanel === 'library' && 'is-active')}><Library className="h-4 w-4" />Lineup & takes</button>
        <button disabled={locked} onClick={() => openEditor(null, true)} aria-label="Import an X or Bluesky post" title="Import an X or Bluesky post" className="ml-auto flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted disabled:opacity-40"><Link2 className="h-4 w-4" /><span className="hidden sm:inline">Import post</span></button>
        <button disabled={locked} onClick={() => openEditor(null)} className="flex items-center gap-2 rounded-lg bg-blue-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-blue-300 disabled:opacity-40"><Plus className="h-4 w-4" />Add a fact</button>
        <button onClick={() => patchSettings({ uiTheme: settings.uiTheme === 'dark' ? 'light' : 'dark' })} className="studio-icon-button" aria-label={settings.uiTheme === 'dark' ? 'Use light workspace' : 'Use dark workspace'}>{settings.uiTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</button>
      </div>
      {storageError && <div role="alert" className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-2 text-xs text-amber-500">{storageError}</div>}
      <div className={cn("studio-grid", settings.previewFocus && "is-preview-focus", openPanel && `show-${openPanel}`)}>
        <aside id="studio-controls" aria-label="Studio settings" className="studio-settings">
          <button onClick={() => setOpenPanel(null)} className="panel-close studio-icon-button" aria-label="Close controls"><X className="h-4 w-4" /></button>
          <div className="studio-tab-bar" role="tablist" aria-label="Studio controls">{([{ id: 'scene', label: 'Scene', icon: SlidersHorizontal }, { id: 'style', label: 'Style', icon: Palette }, { id: 'camera', label: 'Camera', icon: Camera }] as const).map(item => <button key={item.id} id={`tab-${item.id}`} role="tab" aria-selected={tab === item.id} aria-controls={`panel-${item.id}`} onClick={() => setTab(item.id)} className={cn('studio-tab', tab === item.id && 'is-active')}><item.icon className="h-3.5 w-3.5" />{item.label}</button>)}</div>
          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="studio-settings-scroll">
            {tab === 'scene' && <section className="studio-panel"><h2 className="text-sm font-semibold">Set the scene</h2><p className="mb-5 mt-1 text-xs leading-relaxed text-muted-foreground">Switch layouts anytime, even while recording.</p><LayoutPicker value={settings.layout} onChange={changeLayout} />
              {settings.layout === 'split' && <SettingRange id="split-ratio" label="Content / camera split" min={.35} max={.65} value={settings.splitRatio} display={`${Math.round(settings.splitRatio * 100)} / ${Math.round((1 - settings.splitRatio) * 100)}`} onChange={splitRatio => patchSettings({ splitRatio })} />}
              {settings.layout === 'post' && <div className="mt-4"><p className="mb-2 text-sm">Clip</p>
                <div className="grid grid-cols-2 gap-2">{([['full', 'Full screen', Maximize2], ['framed', 'Framed', Square]] as const).map(([id, label, Icon]) => <button key={id} onClick={() => patchSettings({ postStyle: id })} aria-pressed={settings.postStyle === id} className={cn('framing-fit-button', settings.postStyle === id && 'is-selected')}><Icon className="h-4 w-4" />{label}</button>)}</div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{settings.postStyle === 'full' ? 'The clip fills the screen. The creator and a small title sit on top.' : 'The clip sits in a frame under the creator and title. Set its width and height under Frame.'}</p></div>}
              {(settings.layout === 'pip' || settings.layout === 'post') && <SettingRange id="pip-size" label="Camera window size" min={.7} max={1.4} value={settings.pipSize} display={`${Math.round(settings.pipSize * 100)}%`} onChange={pipSize => patchSettings({ pipSize })} />}
              <div className="mt-4 border-t border-border"><SettingToggle id="count-in" label="3-second count-in" value={settings.countIn} disabled={locked} onChange={countIn => patchSettings({ countIn })} /></div>
              <div className="border-t border-border py-3"><p className="mb-2 text-sm">Recording</p>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs text-muted-foreground">File type<select aria-label="Recording file type" value={settings.recordingFormat} disabled={locked} onChange={event => patchSettings({ recordingFormat: event.target.value as StudioSettings['recordingFormat'] })} className="studio-select mt-1 w-full">{(Object.keys(recordingFormats) as StudioSettings['recordingFormat'][]).map(format => <option key={format} value={format} disabled={!recordingType(format)}>{recordingFormats[format]}{recordingType(format) ? '' : ' (not in this browser)'}</option>)}</select></label>
                  <label className="text-xs text-muted-foreground">Quality<select aria-label="Recording quality" value={settings.recordingQuality} disabled={locked} onChange={event => patchSettings({ recordingQuality: event.target.value as StudioSettings['recordingQuality'] })} className="studio-select mt-1 w-full">{(Object.keys(recordingQualities) as StudioSettings['recordingQuality'][]).map(quality => <option key={quality} value={quality}>{recordingQualities[quality].label} · {recordingQualities[quality].video / 1_000_000} Mbps</option>)}</select></label>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">About {recordingQualities[settings.recordingQuality].perMinute} per minute. MP4 uploads directly to Shorts, Reels, and TikTok.</p></div>
              <button onClick={() => setTab('camera')} className="mt-2 flex w-full items-center justify-between rounded-xl bg-muted/60 px-3 py-3 text-sm"><span className="flex items-center gap-2"><Camera className="h-4 w-4 text-blue-300" />Camera & sound</span><span className="text-xs text-muted-foreground">{camera.isActive ? 'Camera on' : 'Set up'}</span></button>
              <div className="mt-5 border-t border-border pt-4 text-xs leading-7 text-muted-foreground"><span className="font-medium text-foreground">Your hands-free toolkit</span><br /><kbd>1</kbd>–<kbd>4</kbd> layouts · <kbd>R</kbd> record / stop<br /><kbd>←</kbd> <kbd>→</kbd> facts · <kbd>↑</kbd> <kbd>↓</kbd> media<br /><kbd>V</kbd> play / pause clip<br /><kbd>Space</kbd> pause recording · <kbd>F</kbd> fullscreen</div>
            </section>}
            {tab === 'style' && <AppearancePanel settings={settings} onChange={patchSettings} />}
            {tab === 'camera' && <CameraPanel camera={camera} settings={settings} onChange={patchSettings} locked={locked} recording={recording} muted={muted} onMute={() => { setMuted(!muted); recorder.setMuted(!muted); }} effectStatus={background.status} effectError={background.error} />}
          </div>
        </aside>
        <StudioPreview cameraActive={camera.isActive} cameraStarting={camera.isStarting} onCameraToggle={() => { if (camera.isActive) camera.stopCamera(); else void camera.startCamera(); }} muted={muted} onMute={() => { setMuted(!muted); recorder.setMuted(!muted); }} fact={currentFact} index={currentIndex} total={facts.length} settings={settings} stream={camera.stream} processedCamera={background.frameRef} stageRef={stageRef} recorder={recorder} countdown={countdown} mediaIndex={activeMediaIndex} playback={playback} framing={framing} reframe={reframe} onReframe={setReframe} onFraming={patchFraming} onGoTo={goTo} onMedia={index => { setMediaIndex(index); clearDrawing(); }} onFullscreen={fullscreen} onStart={startRecording} onCancelCountdown={() => { clearInterval(countTimer.current); setCountdown(null); }} onEdit={() => currentFact && openEditor(currentFact)} onAdd={() => openEditor(null)} onClear={clearDrawing} onSettings={patchSettings} />
        <StudioLibrary fact={currentFact} asset={activeAsset} framing={framing} onFraming={patchFraming} reframe={reframe} onReframe={() => setReframe(!reframe)} visualVisible={settings.layout !== 'camera'} clipSize={clipSize} locked={locked} recordings={recorder.recordings} onDeleteRecording={recorder.deleteRecording} deletingRecording={recorder.deletingRecording} onSelect={selectFact} onEdit={openEditor} onAdd={() => openEditor(null)} onClose={() => setOpenPanel(null)} />
      </div>
    </main>
    {editor && <FactEditor key={editor.fact?.id || 'new'} fact={editor.fact} fromPost={editor.fromPost} onClose={() => setEditor(null)} onSaved={(id, imported) => { selectFact(id); if (imported) changeLayout('post'); }} />}
  </div>;
}
