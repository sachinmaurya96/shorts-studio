# Couture Shorts Studio architecture

The current product has one page, `/shorts`. All other URLs redirect there. Users can author facts, arrange their story, style the video, configure their camera, and record/download a Short from this workspace.

## Feature structure

```text
src/
  App.tsx                         Providers and the single-page route
  index.css                       Global design tokens and workspace light/dark theme
  features/shorts/
    ShortsStudio.tsx              Coordinates the current fact and recording session
    types.ts                      Fact, media, layout, and settings contracts
    studio.css                    Workspace layout and component styles
    state/
      FactsProvider.tsx           Fact mutations and versioned local persistence
      facts-context.ts            Context contract and useFacts
    components/
      StudioHeader.tsx            Brand, save status, workspace theme
      FactEditor.tsx              Saved drafts, visuals, notes, source
      FactLineup.tsx              Select, edit, move, duplicate, remove/Undo
      AppearancePanel.tsx         Video themes, colors, typography and backgrounds
      CameraPanel.tsx             Camera, sound, lighting, background effects
      CameraBackgroundGallery.tsx Professional preset thumbnails and selection
      StudioPreview.tsx           Stage, drawings, navigation, safe-area guides
      ShortsFactsLayout.tsx       Stable canvas and media rendering loop
      RecordingControls.tsx       Recording timer, start, pause/resume, stop
      RecordingLibrary.tsx        Saved take playback and downloads
      LibraryTools.tsx            Portable fact backup and import
      LayoutPicker.tsx            Three camera layouts
      SettingControls.tsx         Accessible setting fields
      ImageUpload.tsx             Persistent background image upload
      DrawingCanvas.tsx           Annotation layer
      DrawingToolbar.tsx          Pen, shapes, colors, eraser, clear
    hooks/
      useStudioSettings.ts        Backward-compatible setting defaults
      useStudioHotkeys.ts         Shortcuts outside inputs and dialogs
      useCamera.ts                Camera permission and track lifecycle
      useCameraBackground.ts      Lazy person segmentation and compositing
      useMediaElement.ts          Resolved media loading/playback lifecycle
      useStageRecorder.ts         Canvas capture, microphone, and durable takes
    lib/
      factLibrary.ts              Storage validation and legacy fact migration
      themes.ts                   Video palettes, font families, default settings
      cameraBackgrounds.ts        Bundled camera scene catalog
      renderShorts.ts             1080×1920 video composition
      canvas.ts                   Cropping, fitting, and source dimensions
      backup.ts                   Media-inclusive fact import/export
  components/ui/                  Shared shadcn/ui primitives
  components/PersistentMedia.tsx  Browser-stored image/video rendering
  hooks/useLocalState.ts          Versioned JSON preference/draft persistence
  hooks/useMediaUrl.ts            Resolve durable media references for display
  lib/storage.ts                  localStorage parsing and IndexedDB blob store
  test/                           Persistence, migration, recorder tests
public/
  camera-backgrounds/             Generated full-size WebP scenes, thumbnails, prompts
  mediapipe/                      Locally served MediaPipe WASM and runtime glue
  models/selfie_segmenter.tflite   Locally served person-segmentation model
scripts/sync-camera-assets.mjs     Copies pinned WASM assets from node_modules
archive/legacy-broadcast/          Inactive news/broadcast reference source
.agents/skills/shorts-studio/       Project workflow skill
```

Legacy source is intentionally outside `src`, disconnected from routing, and ignored by lint. Its historic aliases refer to the old tree; it is reference material, not a separately runnable application. Restore or adapt it only when broadcast features are requested again.

## User flow

1. **Add a fact** opens the on-page editor. Write a hook and optional explanation; attach images/videos. Drafts persist before submission. Private notes and sources are separate from the video text.
2. **Lineup** is the story order. Select any fact, move it up/down, duplicate it, edit it, or remove it with Undo. The active fact is tracked by ID so rearranging does not select another story accidentally.
3. **Scene** selects half content/half camera, full camera, or full content with a bottom-right camera. Adjust split proportion or camera window size. Set the optional count-in.
4. **Style** changes the exported video: palette, custom accent/background color, uploaded background, font, alignment, text size, series name, counter, explanation visibility, and cover/contain media fit. Workspace light/dark mode affects controls only.
5. **Camera** enables the webcam, mirroring, zoom, brightness, microphone, and optional segmented backgrounds: original, blur, solid color, or image. Effects initialize only when requested and a camera is active.
6. **Record** optionally counts down, then captures the vertical stage and annotations. Navigate facts/media and switch layouts during the take. Pause/resume keeps one recording. Fact mutations are locked until stop/save completes.
7. **Stop & save** persists the take. Preview or download it from the recording library. Reload retains facts, uploads, drafts, settings, lineup order, and completed takes.
8. **Export facts** downloads a JSON backup containing the library and embedded media. Import merges new IDs and keeps existing facts. Recordings download separately.

## Persistence contracts

| Store | Contract |
| --- | --- |
| `couture-facts:v2` localStorage | `{ version: 2, facts: Fact[] }`; order is playback order; timestamps are ISO strings |
| `couture-studio:v1` localStorage | Legacy migration source; retained unchanged; queued IDs first, all other facts follow |
| `couture-shorts:v1` localStorage | Video and workspace settings; merge new defaults to retain earlier preferences |
| `couture-fact-draft:new` / `couture-fact-draft:<id>` | New or per-fact unfinished editor drafts |
| `couture-editor:v1` localStorage | Legacy new-fact draft read during transition; cleared after the new draft is successfully added |
| `couture-recordings:v1` localStorage | Recording ID, name, MIME-derived extension, time, duration, byte size, durable media reference |
| `couture-studio-media` IndexedDB, `files` store | Uploaded/recorded Blob keyed by UUID; referenced as `media:<uuid>` |

`blob:` URLs are session-specific display URLs created from IndexedDB and never persisted. Media remains in the existing IndexedDB database; the refactor does not copy or erase recordings. A new empty v2 library stays empty and does not re-run the legacy migration. Storage write failures are visible; completed takes fall back to a download if persistence fails.

Storage is scoped to the browser profile and exact origin (scheme, hostname, and port). Use the same address to recover saved work. Backups provide an independent copy of fact content and uploads.

## Rendering and recording

`ShortsFactsLayout` keeps one 1080×1920 canvas mounted while settings, facts, layouts, and media change. The renderer reads the latest state on a 30 fps loop. Uploaded videos are muted. Presenter notes, sources, settings, guides, and count-in are DOM-only and never included in the video canvas.

`useStageRecorder` captures a second 1080×1920 canvas at 30 fps, drawing the stage followed by the annotation layer. An optional microphone audio track joins this stream. The browser's supported MediaRecorder MIME type determines WebM/MP4 output. Stop flushes the final chunk, persists the Blob and metadata, then releases microphone/capture tracks. Camera tracks belong to `useCamera` and remain active until disabled or the studio unmounts.

## Camera background pipeline

The webcam is shared with an optional person-segmentation pipeline. A reduced-resolution camera frame is segmented at up to 15 fps. The confidence mask preserves the presenter and composites them over the selected blurred/solid/image background. That processed canvas becomes the camera source in `renderShorts`, so effects are applied to both preview and recordings. Mirror, zoom, and lighting are applied by the same renderer.

MediaPipe `@mediapipe/tasks-vision` is pinned to **0.10.32** and dynamically imported only when effects are selected. Runtime files are served from `public/mediapipe`; run `npm run assets:camera` after a deliberate package version change. The implementation tries GPU and then CPU, surfaces initialization errors, and falls back to the original feed. Lighting, motion, and fine hair affect segmentation quality; effects are optional.

The model is downloaded from Google's MediaPipe model bucket:
`https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite`

Vendored model SHA-256:
`191ac9529ae506ee0beefa6b2c945a172dab9d07d1e802a290a4e4038226658b`

MediaPipe package license: Apache-2.0. Preserve the package license alongside the vendored runtime. API guidance: [Google's Image Segmenter documentation](https://ai.google.dev/edge/mediapipe/solutions/vision/image_segmenter/web_js).

## Verification

```sh
npm run typecheck
npm test
npm run lint
npm run build
```

Browser QA should cover adding/editing/reordering facts, editor draft recovery, theme changes, private notes, silent recording with layout changes and pause/resume, saved playback after reload, and the camera effect loading/fallback states. Real-camera segmentation needs a webcam and explicit camera enablement; report when hardware behavior has not been exercised.

A hardware-free browser check is available at `/tests/browser/camera-effects.html` on the Vite dev server. It feeds a synthetic canvas stream into the actual background hook/model and reports successful blur/color/image compositing. This checks model/runtime integration without requesting a webcam; it does not establish real-person edge quality. This harness is outside the production build entry.

## Visual framing and clip playback

Each `FactMedia` can store an optional `presentation` object: fit/cover, zoom, horizontal and vertical position, quarter-turn rotation, horizontal flip, fact-text visibility, clip loop, and playback speed. Old media without this field uses compatible defaults; new uploads start with the entire visual fitted. `lib/mediaPresentation.ts` validates these values and calculates the crop/letterbox geometry. Framing is included in fact backups and restored independently for each visual. Editing fact text preserves the latest visual framing.

`useMediaPlayback` owns the active image/video element and its playback intent. The stage reads that same element. Reframing or changing speed must not replace the element or reset its current time. The clip Play/Pause control is independent of recorder pause: a frozen video frame can remain on screen while voice recording continues. Recorder pause temporarily stops an otherwise playing clip; resuming the recorder respects an intentional manual clip pause. `V` toggles the active clip, while `Space` still pauses/resumes recording.

Video controls provide a seek bar, restart, ±5 seconds, playback speed, loop, and 1/30-second fine seeking (time-based, not a guarantee of source-frame precision). Frame controls provide Fit, Fill, 25–400% zoom, position sliders/nudges, rotate/flip, drag-to-position, center, reset, and optional fact-text overlay. `MediaReframeOverlay` is a preview-only pointer surface; the actual transform is rendered by `drawMedia` into the recorded canvas. Drawing and drag-position modes are mutually exclusive.

Direct visual dragging is enabled by default, including when selecting a fact. The preview's Move visual button and the existing framing-panel toggle control the same mode. Click/hold and drag with a touchpad, mouse, or touchscreen; pointer capture keeps the gesture active beyond the stage edge and cancellation ends it. Double-click or Home centers the visual; arrow keys nudge it (Shift for larger steps). Zoom increases the available crop movement. Drawing mode and positioning remain mutually exclusive. Preview helpers stay outside the recorded canvas; dragging updates the same per-visual saved framing as the sliders.

The stage is larger by default. Focus preview hides sidebars and increases the on-page stage without replacing the recording canvas. Fullscreen remains available.


## Built-in professional camera scenes

Camera → Studio backgrounds offers four AI-generated background plates: Modern Office, Warm Library, Podcast Studio, and Minimal Studio. Full-size WebP images and lightweight thumbnails are bundled in `public/camera-backgrounds`, so image selection does not depend on a third-party image service. The built-in ImageGen prompt set and asset paths are preserved in `public/camera-backgrounds/generation-prompts.json`.

Settings use `cameraBackground: 'preset'` and `cameraBackgroundPreset` (default `modern-office`). Custom `cameraBackgroundImage` remains separate and is preserved when selecting presets. The camera effect hook resolves the selected local scene and composites it through the same person-segmentation pipeline used for uploaded images; recordings therefore include the selected scene. Unknown preset IDs resolve to Modern Office. Existing saved camera modes keep their behavior.
