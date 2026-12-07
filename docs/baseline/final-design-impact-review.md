# Final design integration review — v8.9 / engineering v1.5
7 December 2026. Requester accepted design and requested integration. Engineering choices below are recorded explicitly; DF05 public data contract approved by requester on 7 December 2026 for fictional profiles only. No implementation or test pass claimed.

| DF | Impact | Resolution |
|---|---|---|
| DF01 | FR04/RD07, audio infrastructure | Continuous BGM across allowed routes, Pop only valid transitions within allowlist, Wood Tap count, feedback SFX then voice, replacement jingle; no new completion narration. |
| DF02 | FR03, LearningSession | Ascending selected number concepts, count 0..n, labels and example after n, reset count only. |
| DF03 | FR03, session state | Review/resume preserves practice snapshot; no new attempt or score. |
| DF04 | FR03/05/06 | Fresh UUID and selection on Try Again; previous result immutable. |
| DF05 | FR05/06, public API/cache | Derived personal coins, no wallet. Approved aggregate-only roster extension with reconciliation described in system design. |
| DF06 | FR03/08, navigation | Logo home guard, save guard, teacher revoke/lock; existing security rules prevail. |
| DF07 | QA01, development view | Exact v8.9 assets/CSS, portrait 360/390/430 plus existing landscape. |

Use case view adds review/retry and personal total display within existing actors. Logical view retains four modules and three dependencies; Progress supplies reconciliation data, Reward calculates per-attempt points, Learning presents totals; no teacher dependency. Process view adds review/resume, fresh attempt, aggregate reconciliation and navigation guards. Development view adds shared UI, content adapter and coin projection. Physical view unchanged. No SQLite table, ActivityResult, authentication or sync submission changes. IndexedDB cache payload changes as approved under DF05. Report 1 remains immutable; CP02 lecturer confirmation still open.

## Source audit and conflicts
- 107 manifest entries verified SHA-256 against extracted bytes. 45 questions, nine types of five, distinct IDs/options and one matching correct value checked structurally. Question matrix targets and distractors match the original authoring matrix by inspection; semantic image/audio review still required. JSON uses discriminated stimulus/option/hint kinds including quantity, circle and text; adapt explicitly, do not flatten quantities into labels. Preserve original JSON and stable IDs. No browser or audio playback test.
- Prototype Reports default conflicts with approved Students default: Students wins. In-memory profiles/results and demo PIN are not production code. No prototype persistence/security claims.
- Audio provenance maps Wood Tap to button-click.mp3 and Pop to selection-confirmation.mp3; verify actual sound and licensing before release. No new audio generation. Unused candidates and duplicate feedback files require usage audit. Rights checks for Freesound, ElevenLabs, replacement jingle and visual provenance remain open. System font stack; no external fonts required.
- Reference CSS cascade authoritative for visuals, not for accessibility or security failures. Minimal corrective changes for contrast, focus, target sizes and overflow must be logged, not redesign. All UX-F01–15 Not Tested. Representative learner evaluation requires consent/appropriate supervision; no clinical claims.
