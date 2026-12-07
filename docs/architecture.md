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
      StudioLibrary.tsx           Tabbed lineup, framing, notes, and saved takes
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
      useStageRecorder.ts         Canvas capture, mixed clip/microphone audio, and durable takes
      useClipSound.ts             Active clip sound after the first page gesture
    lib/
      factLibrary.ts              Storage validation and legacy fact migration
      themes.ts                   Video palettes, font families, default settings
      cameraBackgrounds.ts        Bundled camera scene catalog
      renderShorts.ts             Aspect-aware video composition
      layoutGeometry.ts           Stage size, camera window, social post regions and clip box
      postImport.ts               Post link import: downloads, size limit, storage, cleanup
      xPost.ts                    X link parsing and FxTwitter post reading
      blueskyPost.ts              Bluesky link parsing and public API/PDS post reading
      clipAudio.ts                Shared audio graph for clip sound and recordings
      outputFormats.ts            Post format labels and export dimensions
      factTransition.ts           300 ms canvas crossfade between facts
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
server/postMedia.ts                X media download helper (Web Request → streamed Response)
server/postMediaHelper.ts          Vite plugin serving that helper in dev and preview
api/post-media.ts                  Vercel Function serving that helper when deployed
vercel.json                        Function duration and SPA fallback that leaves /api alone
scripts/sync-camera-assets.mjs     Copies pinned WASM assets from node_modules
archive/legacy-broadcast/          Inactive news/broadcast reference source
.agents/skills/shorts-studio/       Project workflow skill
```

Legacy source is intentionally outside `src`, disconnected from routing, and ignored by lint. Its historic aliases refer to the old tree; it is reference material, not a separately runnable application. Restore or adapt it only when broadcast features are requested again.

## User flow

1. **Add a fact** opens the on-page editor. Write a hook and optional explanation; attach images/videos. Drafts persist before submission. Private notes and sources are separate from the video text.
2. **Lineup** is the story order. Select any fact, move it up/down, duplicate it, edit it, or remove it with Undo. The active fact is tracked by ID so rearranging does not select another story accidentally.
3. **Scene** selects half content/half camera, full camera, full content with a bottom-right camera, or the Social post layout. Adjust split proportion or camera window size. Set the optional count-in.
4. **Style** changes the exported video: palette, custom accent/background color, uploaded background, font, alignment, text size, series name, counter, explanation visibility, and cover/contain media fit. Workspace light/dark mode affects controls only.
5. **Camera** enables the webcam, mirroring, zoom, brightness, microphone, and optional segmented backgrounds: original, blur, solid color, or image. Effects initialize only when requested and a camera is active.
6. **Record** optionally counts down, then captures the vertical stage and annotations. Navigate facts/media and switch layouts during the take. Pause/resume keeps one recording. Fact mutations are locked until stop/save completes.
7. **Stop & save** persists the take. Preview or download it from the recording library. Reload retains facts, uploads, drafts, settings, lineup order, and completed takes.
8. **Export facts** downloads a JSON backup containing the library and embedded media. Import merges new IDs and keeps existing facts. Recordings download separately.

## Persistence contracts

| Store | Contract |
| --- | --- |
| `couture-facts:v2` localStorage | `{ version: 2, facts: Fact[] }`; order is playback order; timestamps are ISO strings; optional `post: { platform?, url, name, username, avatar? }` creator credit (`platform: "bluesky"`, otherwise X), where a legacy `avatar` is a `media:<uuid>` reference kept from earlier imports |
| `couture-studio:v1` localStorage | Legacy migration source; retained unchanged; queued IDs first, all other facts follow |
| `couture-shorts:v1` localStorage | Video and workspace settings; merge new defaults to retain earlier preferences |
| `couture-fact-draft:new` / `couture-fact-draft:<id>` | New or per-fact unfinished editor drafts |
| `couture-editor:v1` localStorage | Legacy new-fact draft read during transition; cleared after the new draft is successfully added |
| `couture-recordings:v1` localStorage | Recording ID, name, MIME-derived extension, time, duration, byte size, durable media reference, optional `credits: { url, platform?, name?, username? }[]` (older takes have none) |
| `couture-studio-media` IndexedDB, `files` store | Uploaded/recorded Blob keyed by UUID; referenced as `media:<uuid>` |

`blob:` URLs are session-specific display URLs created from IndexedDB and never persisted. Media remains in the existing IndexedDB database; the refactor does not copy or erase recordings. A new empty v2 library stays empty and does not re-run the legacy migration. Storage write failures are visible; completed takes fall back to a download if persistence fails.

Storage is scoped to the browser profile and exact origin (scheme, hostname, and port). Use the same address to recover saved work. Backups provide an independent copy of fact content and uploads.

## Rendering and recording

`ShortsFactsLayout` keeps one canvas mounted while settings, facts, layouts, and media change. Its pixel dimensions follow the selected output format. The renderer reads the latest state on a 30 fps loop. The active clip's sound goes through `lib/clipAudio.ts` (see Clip sound); transition and background elements stay muted. Presenter notes, sources, settings, guides, and count-in are DOM-only and never included in the video canvas.

`useStageRecorder` captures a second canvas matching the stage dimensions at 30 fps, drawing the stage followed by the annotation layer. One audio track joins this stream: a clone of the clip-sound mix with the optional microphone connected for the take. Browsers without Web Audio add the microphone track directly. `lib/recordingFormats.ts` picks the MediaRecorder type from the **Recording** settings in Scene. `recordingFormat` (`mp4` default, or `webm`) tries H.264 High/Main/Baseline with AAC, then generic MP4, or VP9/VP8 with Opus. If the browser cannot encode the chosen container, the take falls back to the other one with a notice; unsupported options are disabled in the select. `recordingQuality` sets `videoBitsPerSecond`: `standard` 8, `high` 16 (default), `max` 25 Mbps. Audio targets 192 kbps. Encoders treat the bitrate as a target and spend less on simple pictures. The saved name's extension follows the recorded Blob type. The renderer sets `imageSmoothingQuality = 'high'`, because clips are nearly always scaled to the stage. Filling a 9:16 stage with a 16:9 clip enlarges it about 1.8× and stays softer than Fit. Stop flushes the final chunk, persists the Blob and metadata, then releases microphone/capture tracks. Camera tracks belong to `useCamera` and remain active until disabled or the studio unmounts.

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

Each `FactMedia` can store an optional `presentation` object: fit/cover, zoom, horizontal and vertical position, quarter-turn rotation, horizontal flip, fact-text visibility, clip loop, playback speed, clip sound `volume` (0–1, default 1), and the framed X post clip size `boxWidth`/`boxHeight` (fractions 0.1–1 of the clip area; unset follows the visual's shape). Old media without this field uses compatible defaults; new uploads start with the entire visual fitted. `lib/mediaPresentation.ts` validates these values and calculates the crop/letterbox geometry. Framing is included in fact backups and restored independently for each visual. Editing fact text preserves the latest visual framing.

`useMediaPlayback` owns the active image/video element and its playback intent. The stage reads that same element. Reframing or changing speed must not replace the element or reset its current time. The clip Play/Pause control is independent of recorder pause: a frozen video frame can remain on screen while voice recording continues. Recorder pause temporarily stops an otherwise playing clip; resuming the recorder respects an intentional manual clip pause. `V` toggles the active clip, while `Space` still pauses/resumes recording.

Video controls provide a seek bar, restart, ±5 seconds, playback speed, loop, and 1/30-second fine seeking (time-based, not a guarantee of source-frame precision). Frame controls provide Fit, Fill, 25–400% zoom, position sliders/nudges, rotate/flip, drag-to-position, center, reset, and optional fact-text overlay. `MediaReframeOverlay` is a preview-only pointer surface; the actual transform is rendered by `drawMedia` into the recorded canvas. Drawing and drag-position modes are mutually exclusive.

Direct visual dragging is enabled by default, including when selecting a fact. The preview's Move visual button and the existing framing-panel toggle control the same mode. Click/hold and drag with a touchpad, mouse, or touchscreen; pointer capture keeps the gesture active beyond the stage edge and cancellation ends it. Double-click or Home centers the visual; arrow keys nudge it (Shift for larger steps). Zoom increases the available crop movement. Drawing mode and positioning remain mutually exclusive. Preview helpers stay outside the recorded canvas; dragging updates the same per-visual saved framing as the sliders.

The stage is larger by default. Focus preview hides sidebars and increases the on-page stage without replacing the recording canvas. Fullscreen remains available.


## Built-in professional camera scenes

Camera → Studio backgrounds offers four AI-generated background plates: Modern Office, Warm Library, Podcast Studio, and Minimal Studio. Full-size WebP images and lightweight thumbnails are bundled in `public/camera-backgrounds`, so image selection does not depend on a third-party image service. The built-in ImageGen prompt set and asset paths are preserved in `public/camera-backgrounds/generation-prompts.json`.

Settings use `cameraBackground: 'preset'` and `cameraBackgroundPreset` (default `modern-office`). Custom `cameraBackgroundImage` remains separate and is preserved when selecting presets. The camera effect hook resolves the selected local scene and composites it through the same person-segmentation pipeline used for uploaded images; recordings therefore include the selected scene. Unknown preset IDs resolve to Modern Office. Existing saved camera modes keep their behavior.

## Screen-fitted workspace and post formats

The workspace fills the viewport with a compact action strip, no brand/navigation header, and no promotional heading or footer. The preview uses the remaining space after its controls, so clip playback, seeking, fact/media selection, microphone, camera, and recording controls stay visible. Scene/Style/Camera settings and Lineup/Frame/Takes library tabs scroll independently. At narrower widths, Controls and Lineup & takes buttons open panels above the recording dock. Escape or the panel close button dismisses them. Focus preview and fullscreen preserve the same stage canvas.

`outputFormat` is an additive setting in `couture-shorts:v1`. Missing/invalid values use `vertical`; other stored settings and browser media are preserved. Formats: 9:16 (1080×1920), 4:5 (1080×1350), 1:1 (1080×1080), 16:9 (1920×1080), and approximately 1.91:1 (1200×628). Format selection clears annotations and is locked throughout count-in, recording, pause, and saving. Layouts and visual framing remain changeable during a take. Text and camera geometry adapt to the selected frame; PiP text leaves room for the camera window.

Uploaded images/videos and background images are drawn without a dark gradient behind fact text. This applies directly in the canvas renderer, so preview and saved video match. The per-visual text visibility switch remains available under Frame.

The dev-only `/tests/browser/workspace-layout.html` harness checks the real studio in embedded 390×844, 1024×768, and 1440×900 viewports. On a disposable origin, import a fact whose second visual is a video, then run Verify layouts. It checks all five canvas sizes and stage proportions, playback/recording control bounds, document overflow, and phone panel opening/closing. It restores saved studio preferences after the run.

Verified for this workspace change: 15 format/viewport combinations, a silent 1920×1080 recording with independent clip pause, recorder pause/resume and live layout changes, saved playback after reload, and a downloaded VP9 WebM confirmed at 1920×1080 with ffprobe. Live microphone capture and real-camera behavior were not exercised for this change.

## Deleting recordings

**Credits.** `ShortsStudio` collects `factCredit` for every fact that is current while a take is recording or paused, keyed by link. The collection resets when a take starts. The recorder reads it when the take stops and saves it as `credits`. A fact's credit is its imported creator (`post`), or its source when that is an `https://` link. `lib/postCredits.ts` turns credits into plain description text: creator, @handle, platform, and post link, plus one line that rights belong to the creators. Saved credits are validated when read. `CreditCopy` shows that text with a Copy button under each take, and for the current fact in Lineup. A credit line is attribution, not permission to reuse the video.

Each saved take in Takes has a Delete button and a confirmation dialog. Confirming removes its metadata from `couture-recordings:v1` and its Blob from the IndexedDB `files` store. Cached object URLs are revoked after the deletion transaction completes. Other recordings and already downloaded files are preserved. Deletion is disabled during count-in, recording, saving, or another deletion. If metadata persistence fails, the video is not deleted; if IndexedDB deletion fails, the previous metadata list is restored and an error is shown. The dialog stays open for retry on failure.

## Fact transitions

Fact-ID changes crossfade the outgoing rendered frame into the incoming fact over 300 ms total, with smooth ease-in/ease-out opacity. `ShortsFactsLayout` owns the transition compositor in its existing 30 fps draw loop. The effect is drawn into the same recording-stage canvas, so preview and exported video match without recreating the recorder. Initial load, text edits, reordering the active fact, layout changes, and switching visuals within one fact do not start a new fade. Rapid navigation snapshots the currently displayed blend. A dimension change cancels the fade.

When an incoming fact has an unloaded visual, its outgoing frame stays visible until the new image/video is ready, an error is known, or one second passes; the 300 ms fade starts then. The fallback prevents a failed source from trapping the preview on the previous fact. Snapshot canvases are reused and released on unmount.

The dev-only `/tests/browser/fact-transitions.html` harness verifies actual canvas pixels at the start, midpoint, and end of the fade across all five formats in split/PiP layouts, plus rapid navigation. On a disposable origin, Verify fades and recording also makes a silent take through the real component/recorder, switches facts/layouts, pauses/resumes, saves to IndexedDB, and exposes saved playback for reload checks.

## Post import and Social post layout

**Import post** in the action strip opens the fact editor with **Start from an X or Bluesky post** focused (the section is also available when adding or editing any fact). `lib/postImport.ts` picks the platform from the link, then downloads, stores, and cleans up the same way for both. Without `platform` a credit is from X; Bluesky credits carry `platform: "bluesky"` and a domain-style handle. Notices name the platform.

For X, `lib/xPost.ts` accepts x.com, twitter.com, mobile, `/i/status/`, and fxtwitter/vxtwitter/fixupx links. It reads the post from FxTwitter's public JSON API (`api.fxtwitter.com`), because X's own endpoints do not allow browser requests from other origins. The post link is therefore sent to that service.

For Bluesky, `lib/blueskyPost.ts` accepts `bsky.app/profile/{handle or DID}/post/{rkey}` links and `at://` post URIs. It resolves a handle with `com.atproto.identity.resolveHandle` and reads the post with `app.bsky.feed.getPosts`, both on Bluesky's public AppView (`public.api.bsky.app`). The post view offers only an HLS playlist, and `cdn.bsky.app` sends no CORS header. Visuals are therefore read from the post record and downloaded as original blobs from the creator's PDS (`com.atproto.sync.getBlob`). The PDS is found through `plc.directory` or a did:web document, and these endpoints all allow browser requests. Video, image, and quote-with-media posts are supported. If the PDS cannot be found, the credit still imports and the visuals count as unavailable. Bluesky downloads never need the local helper, which refuses non-X hosts.

The import fills `post`, a short starting title (links removed, at most 100 characters), private notes with the full post text, and the source link when those fields are empty. Visuals are saved like uploads, before their `media:<id>` references enter the draft: best MP4 first, falling back to smaller MP4s over the 100 MB limit, never HLS. Cancelling, or a storage failure, removes any media already saved by that import. Saving a new imported post switches the global layout to X post.

`video.twimg.com` returns 403 to downloads requested by another website. At the user's request (December 2026), each download asks X directly first, then retries through `/api/post-media?url=…`. `server/postMedia.ts` implements the helper as a Web-standard `Request` → `Response` function. It is served by the Vite plugin in `server/postMediaHelper.ts` during `npm run dev` and `npm run preview`, and, at the user's later request, by the Vercel Function `api/post-media.ts` on deployment. It fetches server-side without browser headers, and X allows that request. Requests that browsers mark `Sec-Fetch-Site` other than `same-origin`/`none` get 403, so other websites cannot use a deployment as their X proxy; non-browser clients can still call it. Responses are streamed, which also avoids Vercel's 4.5 MB limit on buffered function responses. `vercel.json` gives the function 60 seconds and rewrites every non-`/api` path to `index.html`, so reloading `/shorts` works. Whether X serves Vercel's datacenter addresses can only be confirmed on a deployment; each import streams the video through the function and counts toward the project's Vercel usage. It accepts only HTTPS `video.twimg.com` and `pbs.twimg.com` URLs and refuses redirects. It passes through only image and video responses, enforces the 100 MB limit while streaming, and reports oversized files as 413 so the import tries a smaller MP4. Every helper response carries `x-post-media-helper: 1`. A host without the function answers the same path with its page or a 404, so the studio treats that as no helper and shows the inline notice asking the user to save the video from X. The notice also appears when X refuses the helper. Because of the direct attempt, the browser console shows X's 403 before the retry. Keep the host allowlist when changing the helper. X's terms may not allow this kind of download, and creators' videos are their copyright.

The `post` layout (key `4`) renders entirely in `renderShorts`, so recordings match the preview. It never draws the series name or fact numbering; the creator row appears when the fact has `post` credit. `postStyle` in `couture-shorts:v1` selects the clip style; missing or invalid values use `full`.

**Full screen** (`full`, default): the clip fills the stage over black using the visual's framing. A top scrim carries a small creator row and title (`postOverlayRegions`), and the camera window sits bottom right. Without a creator, the title moves up into the creator row. The drag surface covers the whole stage.

**Framed** (`framed`): `layoutGeometry.ts` defines fixed regions so the clip does not move when titles change length: header (platform badge, name, @handle), title zone (headline and optional explanation fitted with ellipsis), and clip area. The clip's rounded frame takes the visual's rotated shape. It sits above the camera window when that is as large; taller clips use the full height when they fit beside the camera, or when the space above it would be under 30% of the area. The camera window is shared with picture in picture and follows the same size slider. Without a loaded avatar, the creator's initial is drawn. The Frame panel's width and height sliders set `boxWidth`/`boxHeight` for that visual. A custom box grows from the automatic box's centre, is clamped inside the clip area, and may overlap the camera window. The first resize switches the visual to Fill frame; after that a chosen Fit is kept. **Match video shape** and **Reset framing** clear the size. The preview drag surface uses the same clip box, so dragging, zoom, and pan stay aligned in every layout.

## Clip sound

`lib/clipAudio.ts` keeps one `AudioContext` for the studio. `useClipSound` connects the active playback element once the page has had a click or key press, as browsers require: element → gain (the visual's `volume`) → speakers and a `MediaStreamAudioDestinationNode`. The element is unmuted only while connected, and its nodes are reused because an element can be wrapped once. Recording resumes the context during the Record click, connects the microphone to the destination, and records a clone of its track. MediaRecorder keeps only the first audio track, so the clip and voice must share one. Stopping disconnects the microphone and stops the clone, so the mix keeps running for the next take. The playback controls have a mute button and a sound slider. The microphone's echo cancellation does not reliably remove the clip played through speakers, so the Camera panel recommends headphones.

The creator badge in both styles and in the editor card is the platform's logo from `lib/platformLogos.ts` (Simple Icons 13.21.0, CC0): a white X on black with a light ring, or the white butterfly on Bluesky blue. The canvas draws it with a cached `Path2D`. Profile pictures are not downloaded; avatars saved by earlier imports stay in the data and backups but are not shown. Fact backups embed such an avatar like other media. Invalid `post` values (bad handle, non-HTTPS link) are dropped during load without discarding the fact; an invalid avatar reference is dropped on its own.

Saving a new fact also removes `couture-fact-draft:new` directly. The editor closes in the same update, so the draft effect would otherwise keep the previous draft and prefill the next new fact.

Verified for this change: unit tests for parsing, import fallbacks, persistence, backup, geometry in all five formats and three camera sizes, and rendering. In Chrome on a disposable origin: a real post imported its creator, avatar, title, and link, and X returned 403 for the video. Two facts were added with uploaded 16:9 and 9:16 clips, layouts and formats were switched, and a silent take was recorded with pause/resume using Chrome's synthetic camera. Saving, reload, and a 1080×1920 VP9 WebM checked with ffprobe all passed. Real webcam hardware and microphone capture were not exercised. For the helper: unit tests run a real HTTP server for the allowlist, streaming, refusals, size limit, and methods. In Chrome on the dev server, the same post downloaded its 1920×1080 video through the helper after X's 403. The video drew in the clip box with the canvas still exportable. For clip size, clip sound, and full screen: unit tests cover box geometry in all formats, normalization, the Frame and playback controls, the audio graph, and the recorder mix. In Chrome, resizing switched to Fill frame, moved the drag surface with the box, and survived reload. Four takes of a 440 Hz test clip were measured with ffmpeg: clip only had the tone, microphone plus clip had both, a muted clip with the microphone had only the fake microphone, and muted with no microphone was silent. Full screen and Framed were checked with 16:9 and 9:16 clips, with and without creator credit. Real speakers, headphones, and a physical microphone were not exercised. Logos and recording: unit tests cover the logo badge per platform in both styles, MP4 choice, WebM fallback with notice, bitrates, extensions, and setting repair. In Chrome 158, MP4 takes were H.264 High 1080×1920 with AAC audio. Standard, High, and Maximum measured about 3, 5.6, and 6.3 Mbps on a moving test pattern in headless Chrome, which drew about 22 fps. WebM VP9/Opus also recorded. X and Bluesky imports showed their logo badges in the video and editor card. For Bluesky: unit tests cover link forms, video, image, and quote posts, did:web, a missing PDS, error messages, and credit validation. In Chrome, a real bsky.app video post imported its creator, avatar, title, link, and original MP4 straight from the creator's PDS. It rendered in the full-screen Social post layout with the canvas still exportable and persisted after reload.
