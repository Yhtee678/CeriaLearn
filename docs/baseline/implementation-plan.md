# Implementation Plan — CeriaLearn v1.5
Status: design frozen; implementation not started. Suggested workstreams, not assigned individuals. No scope expansion.

| Stage | Owner role | Work and exit gate |
|---|---|---|
| P0 | Lead + all | DF05 approved; confirm lecturer CP02 scope, deployment/HTTPS, rights; establish repo, branch rules, lockfile, CI, fixture data, evidence folders. No secret committed. |
| P1 | Backend | SQLite migrations/seed, repositories, public roster and idempotent progress; unit/integration tests including archive and duplicate payload. |
| P2 | Security/Portal | scrypt PIN, persistent throttle, cookie sessions, CSRF, expiry/revocation, protected CRUD/reports; direct API negative tests before UI. |
| P3 | Learning | Typed content adapter, validate 45 items/assets, ActivityRegistry, LearningManager, count/review/resume/try again, score/reward; deterministic unit tests. Parallel with P1/P2. |
| P4 | Progress | IndexedDB v2 migration, atomic commit, retries, cache, offline/online integration; lost ack, archive, multiple devices. Approved DF05 projection. |
| P5 | UI/Audio | Implement exact v8.9 CSS/tokens/assets and S01–S10; shared components, real error states, AudioController, route guard; integrate P2–P4, no demo PIN or in-memory persistence. |
| P6 | QA + all | Run 111 approved ACs, UX-F01–15, LC/CP02/AU regression, 180 visual samples, separate audio latency, extension branch, multi-device HTTPS, accessibility and responsive tests. |
| P7 | Delivery | Reproducible clean install, evidence traceability, demo/presentation rehearsal, two-page report, access links, rights and lecturer gate; disclose failures. |

Five suggested workstreams: backend/data; security/teacher portal; learning/content; progress/offline; UI/audio. Each owner writes tests and reviews another workstream; lead coordinates integration. Assign names and dates after team availability confirmed. Critical path P0→P1→P4→P5→P6→P7; P2/P3 parallel, UI shell may start early. No fabricated estimates or contributions.

## Verification matrix
DF01: route transition, mute/hidden/autoplay/missing audio, sequence and jingle once. DF02: all 1–5, rapid duplicate tap, reset, word/labels/example. DF03: review before answer, wrong, solved, exact state comparison. DF04: two attempts, distinct IDs, failed save retry same ID, no duplicate points. DF05: stale/no cache, pending→synced, lost ack, snapshot races, two devices, archived history, public response minimization. DF06: logo every route, cancel/confirm, saving guard, offline teacher lock/revoke/back. DF07: screenshots at 1024x768,1366x768,1920x1080 and portrait 360/390/430, long names, roster 1/5/6/9+, large totals, focus, reduced motion, contrast. UX-F15 representative learner evaluation only with appropriate consent; if unavailable report not tested. Keep raw evidence, device/browser, expected/actual and status. No clinical claims.

## Repository and release
Use existing frontend/backend/tests structure; copy approved assets only after rights review; preserve reference and raw bank in design evidence, do not deploy reference.html. Use same-origin HTTPS deployment, localhost HTTP development exception only. README setup/env/migrations/seed/run/test, no actual PIN or session tokens. Test fixtures fictional. No new framework or account system. Final visual comparison against reference, not pixel-perfect claim without screenshots. All implementation and verification pending.
