# Couture project guidance

This repository currently builds a single-page Shorts creation studio. Read `.agents/skills/shorts-studio/SKILL.md` when changing its authoring, styling, camera, persistence, or recording flow. `docs/architecture.md` contains the maintained source map and storage contracts.

Keep the current experience on `/shorts`. Old URLs redirect there. The user has deferred news management, queue screens, template selection, and conventional broadcasting; archived reference code under `archive/legacy-broadcast` is not part of the running application.

Keep feature code under `src/features/shorts`; keep shared UI/storage utilities outside it. Preserve existing browser data when changing schemas. Video-visible effects belong in the canvas renderer so recordings match the preview.

Run `npm run typecheck`, `npm test`, `npm run lint`, and `npm run build` for substantive changes. Test the changed user flow in the browser when browser access is available; report hardware-specific verification limits.
