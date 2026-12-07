# CeriaLearn reference implementation report

The integrated application runs locally from `reference/integration`. The learner flow uses the approved 45-question bank and the supplied v2.1 media, and the teacher flow uses real PIN verification, SQLite-backed sessions and reports. Completed activities commit to IndexedDB before the success screen and synchronize through an idempotent Express API. The five reference branches and reconstruction guides are in [member kits](../member-kits).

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
