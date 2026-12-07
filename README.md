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
   To react to an X (Twitter) or Bluesky post, select **Import post** and paste the post link. The creator's name and @handle (shown beside the X or Bluesky logo), a starting title, the link, and the post's video are filled in, and the studio switches to the **Social post** layout. Bluesky videos download directly from Bluesky. X refuses video downloads requested by websites, so a small helper downloads the video: inside `npm run dev`/`npm run preview` on your computer, and as the Vercel Function `api/post-media.ts` when deployed to Vercel. Other static hosts have no helper. There, or if X refuses anyway, save the video from X and drop it into **Visuals**. X's terms may not allow these downloads; only reuse videos you have permission to use.
2. Arrange your facts directly in the lineup. Edit, duplicate, move, or remove a fact with Undo.
3. Use **Scene** for split screen, full camera, picture in picture, or Social post. Social post shows the creator's small profile and a small title on top with your camera bottom right, and no series name or fact numbering. Its **Full screen** clip fills the screen (the default); **Framed** puts the clip in a box whose width and height you set under **Frame**. Adjust split proportion or camera window size.
4. Use **Style** for five video themes, custom colors and backgrounds, fonts, alignment, text size, and series branding.
5. Use **Camera** to enable your webcam, adjust zoom/lighting/mirroring, choose a background effect, and include microphone audio if wanted.
6. Use **Frame your visual** to Fit/Fill, zoom, move, rotate, or flip each visual. Turn on drag-to-position to compose directly in the preview. A clip has its own Play/Pause, timeline, speed, loop, restart, fine seeking, and sound controls. Pausing a clip keeps recording your explanation.
7. Select **Record Short**. Switch layouts and facts, change visuals, draw annotations, and pause/resume during the same take.
8. **Stop & save**, then preview or download from **Your recordings**. Each take lists the creators whose imported posts appeared in it under **Credit for this video's description**. **Copy** puts it on your clipboard for your post description; Lineup shows the same credit for the current fact. Video records at 1080×1920 and 30 fps. Choose **MP4** (default, H.264) or **WebM** and Standard/High/Maximum quality (8/16/25 Mbps) under **Scene → Recording**; if the browser can't record the chosen type, it uses the other and tells you. The clip's sound plays after your first click on the page and is recorded with your microphone; set or mute it per clip under the preview. Use headphones so the microphone doesn't pick up the clip a second time.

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
| `1`, `2`, `3`, `4` | Split / full camera / picture in picture / Social post |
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
