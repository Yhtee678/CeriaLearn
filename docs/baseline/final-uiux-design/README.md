# CeriaLearn — v8.9 design freeze / engineering handoff
User accepted the prototype design on 7 December 2026. This package is an incremental handoff, not a production implementation or approval of a new engineering baseline. Preserve the exact reference.html appearance. No Figma work. Prior CP01–CP03 requirements remain governing except amendments approved by the engineering owner.

## Inventory
- reference.html: accepted prototype, unchanged.
- public/assets: exact embedded asset bytes, including unused candidates if present; asset-manifest.json records hashes. Do not ship unused assets without review.
- question-bank.json: exact embedded 45 questions; verify against approved content specification before integration.
- prior-handoff-v1.3.md: prior approved UI handoff.
- This README: incremental behavior, integration and verification checklist.

## Proposed baseline amendments (engineering review required)
| ID | Behavior | Integration |
|---|---|---|
| DF01 | BGM persists across welcome/profile/activity selection; no Pop in game; feedback SFX before voice; replacement celebration jingle | AudioController, route policy, asset manifest |
| DF02 | Number cards sorted ascending among selected concepts; live count 0..n, word and per-block label; reveal apple example after count | Learning Management; preserve question selection and first-attempt scoring |
| DF03 | Back to Learn / Resume Practice preserves question order, option order, index, selected answer, solved state, attempts and score | Session state; no new result or reward on review |
| DF04 | Try Again starts a new session with fresh selection and ID; previous completed result remains immutable | Learning, Reward, Progress; commit once per attempt, sync idempotently |
| DF05 | Personal cumulative coins on roster, activity selection and completion; no leaderboard or shop | Derive from unique committed results, including local pending records; reconcile synchronized records without double counting. Public roster totals need explicit data contract/privacy review; teacher reports remain synchronized-only and protected |
| DF06 | Logo Home; confirm unfinished exit; block during save; teacher lock/revoke | Navigation and session protection |
| DF07 | Replace Student 1 avatar, compact coin badge, current student identity, shared reward animation, mobile header and grounded hero | UI components, responsive CSS; preserve tablet/desktop |

## Implementation boundaries
React + TypeScript, IndexedDB, Express, SQLite; keep existing module boundaries. Reference HTML is a visual/interaction oracle, not production code. Keep 3 activities, 45 questions, 5 per attempt, score first response only, reward 10+2*score. Use stable attempt ID and atomic local result commit before celebration; no partial results. Retry save with same ID; retry activity with new ID. Reports must not overwrite previous attempts. Coin totals must distinguish locally known totals from server-synchronized reporting, especially across devices. No new ranking, shop or accounts.

## Screen/component mapping
S01 Welcome: logo, hero, start, teacher entry, audio controls. S02 roster: compact avatar/name/coin badge, dynamic roster states. S03 activity selection: student identity strip, coins, three activity cards. S04 learning/practice: vocabulary speaker, number counter, count blocks, progressive example, review/resume, exit confirmation. S05 completion: reward composition, earned/total coins animate together, Try Again, Continue Learning, Change Student. S06–S10 teacher reports/PIN/management/forms/confirmation: prior handoff governs. Shared components: LogoHome, CoinBadge, StudentIdentity, LiveCounter, CountBlock, RewardComposition, AudioSettings. Reuse reference CSS and assets; extract tokens into implementation theme, avoid wholesale redesign.

## Known prototype gaps / integration blockers
- Records and profiles are in-memory; reload loses them. PIN is a demonstration, not authentication. No real IndexedDB, API, save failure, session revocation or sync verification.
- Prototype opens Reports after PIN; prior approved handoff specifies Students. Implement approved Students default unless engineering approves a change.
- Prototype exit dialog does not prove production focus trapping or save protection. Real save state and errors required.
- Pop is restricted by source AND destination navigation pages in prototype. Preserve accepted behavior, not a broader click rule.
- Asset hashes verified on extraction, not licensing. Confirm Freesound/ElevenLabs provenance and distribution rights, identify unused candidates, and package final fonts if approved; prototype uses system font stack. No new audio generation.
- Exact v1.3 requirements/system-design originals not present in inspected local files; compare DF amendments against authoritative engineering copies before editing. Prior v1.3 UI handoff was inspected. No silent baseline rewrite.

## Verification checklist (not tested unless stated)
- [ ] DF01: route transitions, mute, hidden tab, blocked audio, feedback sequence, no Pop in game, celebration once.
- [ ] DF02: numbers 1–5, ascending selected cards, each count increments once, word/label match, example appears after completion, reset works.
- [ ] DF03: review before answer, after wrong answer and after solved answer; resume preserves all state and first-response score.
- [ ] DF04: two completed attempts produce two distinct results; duplicate finish/retry sync does not duplicate points; failed save never celebrates.
- [ ] DF05: roster/activity/completion totals match unique records; pending-to-synced transition does not double count; archived history preserved; multi-device and offline reconciliation.
- [ ] DF06: logo on every route, cancel/confirm exit, saving guard, teacher revocation/offline lock.
- [ ] DF07: 1024x768, 1366x768, 1920x1080 and portrait 360/390/430 CSS px; no overflow, readable coin labels, grounded hero, touch targets, focus, reduced motion and contrast.
- [ ] Existing CP01–CP03 acceptance criteria, visual feedback <=100ms, offline loaded learning, real teacher authentication and reports.
- [ ] Target-device and representative learner usability evaluation; no claim of proven educational effectiveness.

User design acceptance recorded; no browser automation, production or child usability tests performed in this handoff.
