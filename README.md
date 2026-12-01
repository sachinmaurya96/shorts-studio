# Couture — Shorts Studio

One workspace for making fact-based vertical videos: write, arrange, style, record, and download. React + TypeScript + Vite, with browser-local saving.

## Start

```sh
npm install
npm run dev
```

Open the URL printed by Vite. Every app URL leads to `/shorts`; the older news and broadcast screens are deferred.

## Make a Short

1. Select **Add a fact**. Write a hook, add an explanation, and upload optional visuals. Put private talking points and references under **Presenter notes & source**.
2. Arrange your facts directly in the lineup. Edit, duplicate, move, or remove a fact with Undo.
3. Use **Scene** for split screen, full camera, or picture in picture. Adjust split proportion or camera window size.
4. Use **Style** for five video themes, custom colors and backgrounds, fonts, alignment, text size, and series branding.
5. Use **Camera** to enable your webcam, adjust zoom/lighting/mirroring, choose a background effect, and include microphone audio if wanted.
6. Use **Frame your visual** to Fit/Fill, zoom, move, rotate, or flip each visual. Turn on drag-to-position to compose directly in the preview. A clip has its own Play/Pause, timeline, speed, loop, restart, and fine seeking controls. Pausing a clip keeps recording your explanation.
7. Select **Record Short**. Switch layouts and facts, change visuals, draw annotations, and pause/resume during the same take.
8. **Stop & save**, then preview or download from **Your recordings**. Video records at 1080×1920 and 30 fps; output is WebM or MP4 according to browser support. Uploaded clips play silently.

The larger preview includes a **Focus on preview** button to hide the sidebars.

Workspace light/dark mode is separate from video styling. Safe-area guides, settings, sources, presenter notes, and count-in controls stay outside exported videos.

## Camera backgrounds

Choose Original, Soft blur, Solid color, Your image, or **Studio backgrounds**. The built-in gallery includes Modern Office, Warm Library, Podcast Studio, and Minimal Studio. Pick a thumbnail to select a scene; your choice is saved without replacing your custom upload. A locally served MediaPipe person-segmentation model keeps the presenter over the selected background. Effects initialize only with an enabled camera, and fall back to the original feed if unavailable. Lighting and device performance affect edges and motion.

The runtime/model are included under `public/mediapipe` and `public/models`. When intentionally updating the pinned MediaPipe version, run `npm run assets:camera` to keep WASM in sync. Camera and microphone require HTTPS or localhost and browser permission.

## Saving and backups

Facts, drafts, settings, and recording metadata use versioned localStorage. Uploads and recorded video blobs use IndexedDB. Earlier facts and recordings are retained through migration. Use the same browser profile and exact site address to access saved work.

**Export facts** produces a portable backup containing facts, private notes, and uploaded visuals. **Import facts** merges new facts while preserving existing ones. Download completed recordings separately for independent copies.

## Shortcuts

| Key | Action |
| --- | --- |
| `1`, `2`, `3` | Split / full camera / picture in picture |
| `R` | Record / stop and save |
| `Space` | Pause / resume recording |
| `V` | Play / pause the active fact video |
| `Left`, `Right` | Previous / next fact |
| `Up`, `Down` | Previous / next visual |
| `F` | Fullscreen studio |

Shortcuts are disabled while typing or using the fact editor.

## Project guide

- [Architecture and complete user flow](docs/architecture.md)
- [Project workflow skill](.agents/skills/shorts-studio/SKILL.md)
- [Contributor guidance](AGENTS.md)

Active feature code is in `src/features/shorts`. Deferred broadcast code is retained in `archive/legacy-broadcast` and excluded from the running app.

## Checks

```sh
npm run typecheck
npm test
npm run lint
npm run build
```
# shorts-studio
