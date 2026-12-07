---
name: shorts-studio
description: Develop and verify Couture's single-page Shorts Studio, including fact authoring, video styling, camera backgrounds, local persistence, and recording. Use for changes in this project, not general video editing or publishing.
---

# Couture Shorts Studio

Maintain a complete, local-first flow in `/shorts`: add facts → arrange the lineup → style the video → set up camera and sound → record → preview/download. The root URL and former broadcast routes redirect to this page. Additional news, queue, template-selection, or broadcasting screens are outside the current product scope unless the user requests them.

## Locate the change

Read `docs/architecture.md` at the repository root for the current feature map, storage contracts, and camera pipeline. Read only the relevant source files after locating the affected boundary.

- `src/features/shorts/ShortsStudio.tsx`: coordinates the studio and active fact.
- `components/`: authoring, lineup, settings, preview, and recording controls.
- `state/`: fact CRUD and persistence; `hooks/`: settings, devices, camera effects, and recorder lifecycle.
- `lib/renderShorts.ts`: the video composition. Visual changes that should appear in recordings belong here, not solely in DOM overlays.
- `src/lib/storage.ts`: localStorage parsing and IndexedDB media references.
- `archive/legacy-broadcast/`: inactive reference source. It is excluded from the active app, type checking, and linting. Do not import it into the studio.

Prefer bounded components and hooks within this feature over growing the coordinator into a second application. Put genuinely shared primitives in `src/components/ui` or the existing shared storage/hooks.

## Preserve the flow

1. **Author**: add or edit facts on the studio page. Drafts survive closing the editor and refreshing. Headline and explanation are video content; presenter notes and source are private. Save uploads before adding their `media:<id>` references to a draft. An X or Bluesky post link imports creator credit (`Fact.post`) and the post's visuals through `lib/postImport.ts`. Bluesky uses its public API and the creator's PDS directly. X refuses browser video downloads, so the user chose a retry through the helper in `server/postMedia.ts`. It is served locally by `server/postMediaHelper.ts` and on Vercel by `api/post-media.ts`. Keep its X-only host allowlist, same-site check, redirect refusal, streaming, and size limit. Don't add other download workarounds without asking.
2. **Arrange**: facts play in their persisted array order. Keep the active fact stable by ID when reordering. Additions, edits, duplicates, moves, and removals update the same library. Removal offers Undo. Lock structural edits during countdown/recording/saving while leaving fact navigation and layout changes available.
3. **Style**: video themes, colors, fonts, backgrounds, text visibility, split ratio, and camera window size are persisted settings. Workspace light/dark mode changes the app only. Explain preview-only helpers such as safe-area guides.
4. **Camera**: request camera access when the user enables it. Treat mirror, zoom, lighting, and person-segmented backgrounds consistently in preview and export. Display preparation/error status; original camera remains the fallback if effects fail.
5. **Record**: capture the 1080×1920 canvas plus the annotation canvas, with one audio track: the clip-sound mix from `lib/clipAudio.ts` plus the microphone only when enabled. Never stop the shared mix track; record a clone. The file type and bitrate come from `lib/recordingFormats.ts` and the Recording settings; keep the fallback to the other container. Keep notes, controls, guides, and count-in overlays out of the video. Layout/fact/media changes must not recreate the recorder or its source canvas. Pause/resume should preserve one take.
6. **Save**: save completed video blobs in IndexedDB and their metadata in localStorage, including the credits of imported posts shown during the take. Match the downloaded extension to the actual MIME type. Release capture and microphone tracks after stopping or unmounting. If persistent saving fails, preserve the take as a download and show the failure.
7. **Recover**: reload facts, settings, drafts, uploads, and recordings from the same browser/origin. Fact backups embed their media, merge by ID, and preserve existing facts. Keep recordings independently downloadable.

## Data invariants

- Keep versioned storage keys. Migrate old `couture-studio:v1` news into `couture-facts:v2` without deleting the original records. Include unqueued facts; preserve queued order first.
- Leave `couture-shorts:v1`, `couture-recordings:v1`, and the `couture-studio-media` IndexedDB database compatible with prior saves. New setting fields need defaults and validation.
- Never persist temporary `blob:` object URLs as durable media references or put large video blobs in localStorage.
- Do not report successful saving when storage writes fail. Do not clear all browser storage as a debugging step.
- Permission prompts or failed optional camera effects must not erase drafts, facts, or a completed take.

## Camera model assets

MediaPipe is pinned in `package.json` and dynamically imported only for enabled background effects. WASM lives in `public/mediapipe`; the person model lives in `public/models`. These runtime assets are served by the application, not a third-party CDN.

After deliberately changing the MediaPipe package version, run `npm run assets:camera` and verify effects with the corresponding local runtime. Preserve source attribution and the model checksum in `docs/architecture.md`. Keep a failed effect recoverable through the Original option.

## Verify and hand off

Run checks appropriate to the changed boundaries:

```sh
npm run typecheck
npm test
npm run lint
npm run build
```

For changes to authoring/persistence, verify create, edit, rearrange, close/reopen draft, and reload. For render/record changes, make a short silent take, switch layouts, pause/resume, stop/save, reload, then play it from the library. Verify styles in both the preview and saved playback. Use disposable data in a separate browser origin when possible.

When camera backgrounds change, verify model initialization and fallback; test real-camera person edges when hardware access is available. Report any untested hardware behavior directly. Keep device access off during a silent recording test.

Update architecture/workflow documentation when paths, storage formats, or behavior change. Deliver a working local result and state which checks passed. Deployment or uploading videos is a separate user request.
