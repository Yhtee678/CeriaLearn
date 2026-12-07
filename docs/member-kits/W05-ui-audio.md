# W05 UI and audio

Base `75061ac`, head `f2c76fd`, integration `834e5da`. Run `git diff 75061ac..f2c76fd`. Build after integrating W01 through W04 and extracting the approved v2.1 handoff locally.

- `client/main.tsx` renders learner screens from live state. `client/teacher.tsx` owns authenticated UI and clears sensitive state on lock. The approved stylesheet and production overrides are in `client/reference.css` and `client/production.css`.
- `client/audio.ts` owns all playback, persisted gains, cancellation and celebration. The session loads essential images and retains audio opportunistically.
- Run lint, build and the Playwright suite from README. Welcome and roster passed six viewport checks. The integrated browser exercises student selection, all activities, offline completion and teacher management. Compare all screens against v8.9 and verify audio, keyboard, contrast and device behavior before claiming complete visual and accessibility coverage.

The original media is supplied separately and remains private pending rights clearance.

### v8.9 restoration

`client/main.tsx` and `client/components.tsx` reconstruct the reference header, identity, coin badge, speaker, guided examples, practice presentation, and reward composition while rendering the existing application state. `client/production.css` retains the viewport shell, provides short-landscape sizing, and keeps retry text readable. `client/teacher.tsx` presents the live portal using the reference panels and dialogs. Run `npm run test:e2e -- fidelity --workers=3 --output=test-results/ui-fidelity` for local prototype/production captures at the six approved sizes.

The production experience refinement stages next-screen media from `client/main.tsx`, deduplicates image fetch and decode in `client/media.ts`, and schedules the prepared feedback pair in `client/audio.ts`. Use the browser media-readiness and audio specs to reproduce the timing evidence.

## Release-readiness handoff

The final browser shell is in client/app, with CSS cascade order under client/styles. Provision the authorized media using npm run setup and start both services with npm run dev. Demonstrate compact mobile controls, the expanded counting state, and ordered feedback audio. Use the fidelity and audio test specs for browser evidence. Physical-device audibility and asset redistribution clearance remain open.
