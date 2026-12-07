# W05 UI and audio

Base `75061ac`, head `f2c76fd`, integration `834e5da`. Run `git diff 75061ac..f2c76fd`. Build after integrating W01 through W04 and extracting the approved v2.1 handoff locally.

- `client/main.tsx` mounts the shell in `client/app/App.tsx`. `client/teacher/TeacherPortal.tsx` owns the authenticated UI and clears sensitive state on lock. The approved stylesheet and production overrides live under `client/styles`.
- `client/audio.ts` owns all playback, persisted gains, cancellation and celebration. The session loads essential images and retains audio opportunistically.
- Run lint, build and the Playwright suite from README. Welcome and roster passed six viewport checks. The integrated browser exercises student selection, all activities, offline completion and teacher management. Compare all screens against v8.9 and verify audio, keyboard, contrast and device behavior before claiming complete visual and accessibility coverage.

The original media is supplied separately and remains private pending rights clearance.

### v8.9 restoration

`client/app/SceneChrome.tsx`, `client/components.tsx` and `client/learning/LearningScreen.tsx` render the shared controls and learning interactions. `client/styles/production.css` sets the viewport shell and short-landscape sizing. Run `npm run test:e2e -- fidelity --workers=3 --output=test-results/ui-fidelity` for local prototype/production captures at the six approved sizes.

The production experience refinement stages next-screen media from `client/app/App.tsx`, deduplicates image fetch and decode in `client/media.ts`, and schedules the prepared feedback pair in `client/audio.ts`. Use the browser media-readiness and audio specs to reproduce the timing evidence.

## Release-readiness handoff

The final browser shell is in client/app, with CSS cascade order under client/styles. Provision the authorized media using npm run setup and start both services with npm run dev. Demonstrate compact mobile controls, the expanded counting state, and ordered feedback audio. Use the fidelity and audio test specs for browser evidence. Physical-device audibility and asset redistribution clearance remain open.
