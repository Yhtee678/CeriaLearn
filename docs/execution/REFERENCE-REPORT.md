# CeriaLearn reference implementation report

The review candidate runs locally from `refactor/release-readiness`. The learner flow uses the approved 45-question bank and the supplied v2.1 media, and the teacher flow uses real PIN verification, SQLite-backed sessions and reports. Completed activities commit to IndexedDB before the success screen and synchronize through an idempotent Express API. The five reference branches and reconstruction guides are in [member kits](../member-kits).

## Branch history

| Workstream | Base | Head | Integration |
|---|---|---|---|
| Foundation | e1e7b63 | 0a77c99 | base for reference/integration |
| W01 Backend and database | 0a77c99 | 353c3c1 | ec21fcb |
| W02 Security and teacher portal | ec21fcb | 409c15b | c9b1bea |
| W03 Learning and rewards | c9b1bea | 1ad3c47 | d478b96 |
| W04 Progress and offline | d478b96 | e890ee8 | 75061ac |
| W05 UI and audio | 75061ac | f2c76fd | 834e5da |

Browser audio verification uses the headless browser's silent output so the media clock advances with no physical audio device. The pre-restoration runtime candidate `7cda4cf` also separates the reward module and adds roster fallback and offline teacher revocation checks.

## Recorded verification

- Source archives extracted with recorded SHA-256 hashes. The asset manifest matched 107 files in size and SHA-256. The 45 questions contained one matching answer each, five per type across nine types, and all referenced files were present. Visual meaning and pronunciation still need a human review.
- Clean local clone of `834e5da` passed `npm ci`, lint, build and six unit/API tests on Node 24.14.0 and npm 11.9.0. The SQLite driver in this Node release reports an experimental warning. Hosted CI has not run.
- The documented server command started the built application, served its logo, and returned five SQLite-backed fictional profiles. Both resource responses returned HTTP 200.
- Dependency audit returned zero known vulnerabilities on the installed lockfile at the time of verification. Local TLS smoke test on `834e5da` verified an HTTPS login with a host-only Secure, HttpOnly, SameSite=Strict cookie and a no-store response. Deployment HTTPS and a full secret audit remain open.
- All 20 browser tests passed on 7cda4cf. Lint, build, and six unit/API tests also passed on that commit. Browser workflows exercised all three activities, offline completion and reconnect, aborted IndexedDB save, lost acknowledgement, concurrent tabs, missing Web Locks, teacher profile management and a synchronized history lookup.
- Six welcome and roster viewports passed the automated layout and overflow checks. Screenshots are stored under ignored `test-results` directories. Visual parity of every screen, long names and large totals, full keyboard/touch and contrast checks remain open.
- All 180 correct-feedback paint samples passed the 100 ms threshold. Median was 12.079 ms, P95 was 22.064 ms, and the maximum was 29.942 ms. The browser traced the click and sampled the rendered feedback colour from compositor screenshots. The six groups covered three activities online and offline with sound enabled. Incorrect-feedback paint timing remains unmeasured.
- The same browser run recorded the effect playing event at 1177.8 ms, the bounded timeout pausing it at 2510.5 ms, and the voice playing event at 2555.1 ms. A focused run separately observed the effect ending naturally before the voice. These are media events in silent-output Edge. Physical device timing and audibility remain unverified. Raw sample values are in [quality evidence](quality-evidence.json).
- Shape Recognition on isolated `experiment/shape` commit `4161961` built, passed six unit/API tests, and passed all 19 browser tests, including the 18 cases in the then-current suite. It awarded 20 coins and synchronized through the unchanged reward, progress and portal code.

## Release status

This is a local integrated build with partial release verification. Asset rights, lecturer scope and AI-assisted work policy, representative learner consent and evaluation, acoustic audition, independent review, and hosted CI remain open. The [acceptance matrix](acceptance-matrix.csv) has 43 passes, 104 criteria with incomplete or unexecuted coverage, and one blocked representative learner evaluation across 111 engineering, 22 consolidated UX, and 15 legacy verification rows.

The scenario families in VERIFICATION.md retain their original definitions. Current evidence covers parts of LC-T01 through LC-T10 (bank, selection, review, scoring and loaded-session offline), CP02-T01 through CP02-T14 (focused direct API checks and teacher browser workflows), AU-T01 through AU-T10 (silent-sink feedback sequencing), and DF01 through DF07. Within COIN-01 through COIN-12, the exercised cases include offline commit, lost acknowledgement, duplicate submission, same-origin concurrent tabs, request bounds, and missing Web Locks. A separate two-device race, stale and corrupt cache recovery, and profile-only refresh/reload scenarios still require explicit evidence.

The public APIs are limited to the fictional assignment environment. The configured browser supports continuation of loaded offline sessions. Unknown and stale coin totals are labeled, and the approved 500-receipt limit prevents fresh reconciliation when a device retains more than 500 attempts. Source and test execution use a single root npm package with client/server directories. The proposed npm workspace split was deferred.

No remote push, public release or release tag was created. Follow [local setup](../../README.md) and the [execution checklist](TASKS.md) to reproduce the implementation and continue release verification.

## v8.9 fidelity restoration

The production shell keeps document-level scrolling and an edge-to-edge viewport. The imported reference stylesheet matches the handoff after line-ending normalization. Production overrides adapt that cascade to the viewport. Header navigation, illustrated coin badges, activity identity, decorative blocks, and the audio settings dialog use the v8.9 structures. Guided learning uses the approved example images, teaching sentences, replay controls, count guidance, and numbered apple reveal. Practice hides text stimuli already spoken by the prompt and uses the reference option, hint, and navigation states. Completion uses the original stars, sparkles, curved ribbon, and action labels with the real save/sync status. Teacher screens use the reference header, panels and dialogs with the approved Students landing tab and live authentication.

Matching viewport/state captures are generated by `npm run test:e2e -- fidelity --workers=3 --output=test-results/ui-fidelity-final`. The comparison opens the extracted prototype HTML directly in Edge and navigates its real controls alongside production. The optional ignored `.reference/ui-before` build adds before captures. Screenshots and the handoff media remain local. The prototype frame can clip lower content. The production shell uses height-aware sizing and scrolls naturally when content exceeds the viewport.

The prototype's simulated PIN, temporary profiles, report rows and storage status are replaced by the live engineering behavior. The prototype's extra teacher filter and default report selection were left outside this restoration under the existing production workflow. The underlying learner selection, scoring, persistence, synchronization and access controls continue to use the engineering implementation.

The visual run passed at 1024x768, 1366x768, 1920x1080, 360x800, 390x844, and 430x932. It saved 258 local captures, including 30 before-restoration captures and before/after examples of the reported layouts. At 1366x768 the compared lesson paths covered all nine question types and their hints. The run checked desktop heights for activity selection, guided learning including the expanded counting example, solved practice, and completion. It also covered resume, staff forms, exit confirmation, and empty reports. The retained differences include the production viewport, live engineering states and the native accessible dialog behavior. Screen-reader checks and physical-device audio verification remain open.

The affected regression run passed lint, build and type checking, all six unit/API tests, and all 20 browser regressions. The browser regressions included the 31-profile roster and all six viewport variants with a 40-character name and 15-digit coin total. All 180 correct-feedback paint samples were within 100 ms, with a 35.158 ms maximum. Raw browser results are in ignored `test-results/ui-fidelity-regression.json`. The paint test samples the feedback panel after its option row has laid out, so the probe follows the selected-option status label.

## Responsive proportion refinement

Production now uses shared width- and height-aware tokens for typography, controls, spacing and panel widths. Landscape layouts use available height to size the hero and activity artwork, and the expanded counting example retains space for its navigation. Wide-screen roster cards grow with the viewport. The reward star, ribbon and summary carry more visual weight next to the celebration character. The comparison suite also checks the control label-to-height relationship, the 48 px target, hero aspect preservation and larger wide-screen roster cards against the prior build.

Local comparison captures are under `test-results/ui-polish-final`. They can be reproduced with `npm run test:e2e -- fidelity --workers=3 --output=test-results/ui-polish-final`. Set `CERIA_VISUAL_BEFORE` to a previous local Vite build directory to include before captures.

Verification passed lint, build and type checking, six unit/API tests, six visual comparison cases and 12 focused browser regressions. The desktop comparison confirmed the default roster and learning flows, including the expanded count example, fit at the approved landscape sizes. The larger roster and portrait views continue to scroll where their content requires it.

## Production experience refinement

Welcome warms the approved avatars and coin image. Student Selection warms the activity covers and decorations. Session entry waits for decoded learning images, and gameplay prepares celebration media independently. Static media has a one-day cache lifetime. In a local cold-to-warm browser run, the fifth avatar and Number Recognition cover each transferred once. The initial roster request took about 5 ms on loopback, and the avatar and cover transferred in about 13 ms each. No roster request ran on Welcome. A delayed roster response showed a localized loading message. Holding the celebration image request open did not delay the first learning card.

Correct and retry assets are decoded ahead of use and scheduled consecutively on the same audio clock. The correct effect had about 121 ms below the diagnostic PCM threshold at the end of its 760 ms buffer. The approved asset is preserved in full. The fallback still stops the effect before starting the voice and has a bounded deadline. Browser scheduling measurements and HTML media events do not establish physical-device audibility.

Reports opens on successful teacher authentication under the [navigation amendment](UIUX-ACCEPTANCE.md). Welcome and Completion use a centered landscape composition. The mobile header uses one controls row at the approved portrait sizes with the full accessible names and 48 px targets. Composition captures are stored locally in `test-results/experience-visual-final`.

Final browser evidence is in `test-results/experience-final.json`. The 24 regression cases and six unit/API tests passed after lint and build. All 180 correct-answer paints were within 100 ms, with a 30.391 ms maximum. The decoded feedback pair had a 0 ms scheduled gap. With the media fallback forced, the measured pause-to-voice-playing gap was 49.6 ms in silent-output Edge. The cross-tab lock can still delay a local save behind a reconciliation request already in flight.

The six viewport comparison runs passed. Reviewed captures show the centered Welcome and Completion compositions and the compact controls row at 360, 390, and 430 CSS pixels.

## Release-readiness refactor

The starting checkout was `03e779f` on `refactor/release-readiness`. `fff5442` merged a main history that already contained the Shape experiment from `0d4098e` (PR #3). `b394ef4` removes Shape from official registration and default tests, restores the 45-question assertion against the complete registry, and keeps the valid audio and paint measurements from `98af126`. The original experiment stays at `4161961`. The reporting fallback displays the raw historical activity ID when a registry title is unavailable. No historical results were migrated or removed.

| Package | Before | Candidate |
|---|---|---|
| WP01 official scope | Experimental fourth entry in the learner registry | Three registered activities and 45 questions, with the original experiment isolated |
| WP02 shell and learning | Entry, service construction, navigation and all learner views in main.tsx | Thin entry, typed screens and application instances in client/app, guided and practice rendering in client/learning/LearningScreen.tsx |
| WP03 teacher | Portal lifecycle, transport and report HTML in client/teacher.tsx | Explicit guarded lifecycle in TeacherPortal.tsx with transport in teacherApi.ts and report presentation in ReportsPanel.tsx |
| WP04 services | Progress requests, projection and synchronization in one browser file. Public handlers alongside Express composition | Progress manager, transport/validation and projection separated. Express composition delegates public routes to server/api/progress.ts. SQLite and teacher authorization retain their original implementation |
| WP05 styles and media | Cascade in root client files. Server pointed at the private design handoff | Same ordered cascade under client/styles. Manifest-validated public/assets served only through /media in the documented workflow |
| WP06 onboarding | Separate manually coordinated dev processes | npm run setup validates media/configuration. npm run dev starts both services, with npm run frontend and npm run server available separately |
| WP07 verification | Historical evidence plus current blended tests | Candidate evidence follows below, with correct and incorrect compositor coverage and targeted offline/security/browser checks |

Structural changes are in `4afd366`. Runtime asset provisioning and combined startup are in `3144426`. Learning owns decisions and session transitions. Reward remains a pure injected calculator. Progress coordinates durable local commits and synchronized receipts. Teacher owns authorization-aware data presentation and consumes synchronized results. The service boundaries, ActivityResult fields, database schema, protected transport, and accepted learner and teacher DOM remain compatible.

The tested implementation is `3144426` with the regression coverage at `8912482`. The documentation commit on top contains the evidence. The application connects Learning (`client/learning`) to Reward (`client/reward`) and Progress (`client/progress`) at composition time. Teacher (`client/teacher`) reads synchronized backend records through its protected API. The Progress manager coordinates requests, IndexedDB records and coin projection through its local collaborators. The backend keeps Express wiring in `server/app.ts`, public handlers in `server/api/progress.ts`, and teacher authorization and SQLite logic behind the existing contracts.

### Verification and evidence

- `npm run lint`, `npm run typecheck` and `npm run build` passed. `npm test` passed all six unit/API tests across four files.
- The corrected official baseline passed six v8.9 visual comparisons. The first final comparison passed five sizes and failed the 1920×1080 comparison because its assertion expected wider cards than the earlier, pre-polish build. The corrected-baseline comparison explicitly asserts equal card width and retains the original growth assertion for the earlier build. The rerun passed all six sizes using `CERIA_VISUAL_BEFORE=.reference/release-baseline` and `CERIA_VISUAL_BEFORE_MODE=corrected-baseline` with `npm run test:e2e -- --grep "v8.9 comparison" --workers=3 --reporter=list,json --output=test-results/release-visual-final`. Local captures and review sheets are in that output directory.
- Reviewed production and corrected baseline Welcome, roster and learning captures at all six sizes, plus prototype Welcome, production Completion and the tablet Reports screen. The refactor retained the exact compiled CSS asset, `index-Cu20mNXO.css`. Before/after roster captures sometimes caught different coin-loading states. The rendered layouts and control placement matched. The approved production scenes cover the viewport and retain the same differences from the framed prototype.
- `npm run test:e2e -- --grep-invert "v8.9 comparison" --workers=1 --reporter=list,json --output=test-results/release-regression` passed 28 cases with zero skips or flaky results. The run includes the three official activities, teacher navigation and CRUD, loading and media reuse, 48 px Welcome targets, keyboard focus, reduced motion, and an expanded roster with long names and large coin totals. Calculated contrast ratios for the approved solid color pairs were 13.68:1 for dark text on the light panel, 9.89:1 for dark text on yellow, 6.45:1 for purple on the light panel, 6.73:1 for white on purple and 5.57:1 for the coin pill. A full contrast and assistive-technology audit remains open.
- The compositor recorded 360 paint samples, with 30 correct and 30 retry cues per activity in each network state. All samples met the 100 ms target. Median was 13.897 ms, P95 was 22.111 ms and maximum was 57.320 ms. Retry hint visibility was also asserted. Headless Edge 158 used a 1366×768 viewport with app sound enabled and browser output muted. The decoded effect-to-voice schedule had a 0 ms gap. In the forced media fallback, the effect pause preceded voice playback by 98.9 ms. See [recorded measurements](quality-evidence.json).
- Offline regression passed local persistence during backend outage, several pending records, reload recovery, an independent browser context reading the synchronized total, lost acknowledgement without duplicate coins and concurrent same-browser tabs. A deliberately held Web Lock reproduced a wait before completion and completion resumed after release. The network operation has a five-second request timeout. The lock queue has no independent acquisition deadline, so arbitrarily held or queued locks can delay completion. The refactor keeps the existing consistency rules and does not add a timeout that could bypass them.
- Teacher checks exercised direct authorization, PIN format and leading zero, throttling, idle and absolute expiry, logout and replay, CSRF and Origin validation, offline lock and protected-state clearing, independent sessions, student validation, stale versions, archive and restore. The system remains a supervised demonstration using fictional profiles.
- Clean local checkout at `3144426` passed `npm ci`, setup with the authorized handoff, and a second idempotent setup. The manifest verified 107 runtime files. `npm run dev` served the Vite entry, proxied public and authenticated API requests and served a runtime image. Source installation is reproducible. A fully provisioned runtime requires authorized media and local credentials.
- The original Shape branch remains at `4161961`. The separate local `experiment/shape-release-readiness` branch at `b89e86b` adds only the original activity subclass and its registration in `client/learning/content.ts` on top of `3144426`. Typecheck passed and a browser completed Shape, earned 20 coins and reached Synced against an isolated development database. The official exact-three regression remains on the candidate. The isolated extension received a smoke check. Its full experiment regression remains open.

### Review gate

The matrix has 148 records. It moved from 43 PASS, 104 NOT TESTED and one BLOCKED to 46 PASS, 101 NOT TESTED and one BLOCKED. The remaining entries retain their prior status where evidence is partial. Candidate GitHub Actions results are unverified. Independent review, hands-on learner or educator validation, physical-device audio and accessibility checks, asset redistribution rights and course approval remain outstanding. The five [member guides](../member-kits) are ready for handoff. The candidate is suitable for owner engineering review. Hold publication and release authorization pending the outstanding gates.

### Review commands

Follow [setup](../../README.md) from a clean source checkout with authorized private media, then run:

```text
npm run setup
npm run lint
npm run typecheck
npm run build
npm test
npm run test:e2e -- --workers=1
git diff 03e779f..HEAD
```

The five team guides describe the actual candidate files and demonstration paths. Prior branch history is retained for attribution. Candidate review and release approval remain with the owner.

## Final corrective and evidence pass

The corrective implementation is `bc5457e`, from clean checkpoint `0b7851f` on `refactor/release-readiness`. The final tested tree at `73dbf30` also restores the seeded roster after the test-only profile workflow. The documentation commit above it records this pass. Earlier sections describe their respective checkpoints. The exact registry check verifies the three official activities and 45 approved questions. One browser test uses an unregistered historical ID solely to verify report compatibility. The old teacher component and previous CSS locations were already absent. The original Shape branch at `4161961`, the isolated reproduction at `b89e86b`, and all existing workstream branches are preserved.

### Lock acquisition and recovery

The shared coordination helper now requests the same-origin progress lock with an abort signal and a six-second acquisition timer. The timer gives a preceding five-second HTTP request time for its accompanying local transaction. Acquisition clears the timer before the operation begins. A queued request rejected with `ProgressLockTimeoutError` runs no operation. Commit, roster refresh, snapshot refresh and sync still use the same lock and transaction boundaries. The existing no-Web-Locks fallback remains available, with fresh coin reconciliation disabled in that case.

A completion timeout reaches the existing save-error screen. Retry Save keeps the original immutable result and Attempt ID. Success still follows IndexedDB commit. A background sync acquisition failure leaves the pending record and its transport retry metadata intact. The scan reschedules using the existing two-second recovery delay, and a timed-out snapshot leaves the displayed total stale until a later successful refresh. Roster acquisition failure follows the existing caller error path. Sustained contention can still require a later retry. The six seconds cover acquisition only.

Headless Edge passed the focused temporary-contention, completion-timeout and background-timeout cases. Tests held the actual same-origin lock in another page, inspected IndexedDB and backend receipts, and verified cancellation removed the queued save request. Retry submitted the original ID and one reward, then reconciled the cumulative total. In the background case, a timeout left pending contents unchanged and the worker completed after release without a page error. Expanded tests also verified cold and warm roster failures, all bank definitions, a second completed Try Again attempt, and teacher report count, average, points and exclusion of pending records.

The first combined browser run at `bc5457e` passed 30 functional cases. All six visual cases failed because a roster management test had left an extra active test profile in the shared in-memory database. The test now verifies the public list immediately after archive and restore and archives its fixture at the end. The production assertions and visual roster expectation are unchanged.

### Final local gate

On Windows AMD64 with Node 24.14.0 and headless Edge 158.0.4370.61, `npm run lint`, `npm run typecheck`, and `npm run build` passed. `npm test` passed six unit/API cases in four files. The focused command `npm run test:e2e -- --grep "already-held|lock timeout" --workers=1` passed all three cases on the corrective implementation.

On `73dbf30`, `npm run test:e2e -- --workers=1 --reporter=list,json --output=test-results/corrective-verified` passed all 36 cases with zero skips or flaky results. This includes the three focused cases and the six comparisons against v8.9 at 1024×768, 1366×768, 1920×1080, 360×800, 390×844 and 430×932. The run used `CERIA_VISUAL_BEFORE=.reference/release-baseline` and `CERIA_VISUAL_BEFORE_MODE=corrected-baseline`. The build retained CSS asset `index-Cu20mNXO.css`. Reviewed final Completion captures at tablet, desktop and narrow portrait. Their layout agrees with prior captures, with a higher total from the combined test run. The broader earlier screenshot review remains applicable.

The final paint rerun used sound-on, muted-output Edge at 1366×768. Click markers and compositor frames yielded 30 correct and 30 retry cues per activity in each of the online and offline conditions. Retry hints were separately asserted visible. All 360 samples met 100 ms. Median was 13.717 ms, P95 was 21.872 ms and maximum was 56.906 ms. Separately, decoded audio had a nominal 0 ms scheduling gap, and forced media fallback measured 44.6 ms from pause to voice playing. These audio timings are browser events. [Quality evidence](quality-evidence.json) retains raw sample arrays and earlier runs.

### Acceptance disposition

The 148 acceptance criteria remain intact. At `0b7851f` the matrix had 46 PASS, 101 NOT TESTED and one BLOCKED. It now records **67 PASS, 80 NOT TESTED and one BLOCKED**. Reconciliation promoted 22 rows and reclassified the current full Shape regression as partial while preserving the historical result. The 80 open rows comprise 71 with partial evidence, six missing executable verification, two requiring deployment checks, and one requiring human and physical-device evaluation. The blocked criterion requires authorized learner evaluation and physical devices. These status counts describe verification coverage. Composite criteria stay open when any required claim lacks evidence. The [matrix](acceptance-matrix.csv) records the evidence and gap per criterion.

### Review and release gates

The authorized local provisioning workflow and unified development startup remain as documented in the [README](../../README.md). A final local `npm run setup` validated all 107 provisioned assets and the existing teacher configuration. The clean-checkout installation and combined startup evidence belongs to the earlier runtime setup checkpoint. Teacher authentication still opens Reports. All five member guides reflect the current file layout. The Assignment 1 report and historical decisions remain in place.

The local engineering gate passed, and the candidate is suitable for owner review. Full assistive-technology, touch, audio and physical-device checks, HTTPS deployment checks, learner evaluation, hosted CI for this candidate and independent owner review remain open. Academic submission still depends on lecturer approval and applicable AI-use policy. Public distribution still depends on asset redistribution rights and a separate owner release decision.

Run from a provisioned checkout with the private prototype and local Edge available.

```powershell
git switch refactor/release-readiness
git status --short --branch
git rev-parse HEAD
git diff 0b7851f..HEAD
npm ci
npm run setup
npm run lint
npm run typecheck
npm run build
npm test
npm run test:e2e -- --workers=1
npm run test:e2e -- --grep "already-held|lock timeout" --workers=1
```
