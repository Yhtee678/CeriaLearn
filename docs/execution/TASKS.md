# Execution backlog
All tasks NOT STARTED. Update status, owner, commit, evidence path and blockers inline. Agent owns reference tasks; humans own approvals and actual team contributions.

| ID | Workstream | Task / exit evidence | Depends |
|---|---|---|---|
| T00 | Foundation | Import frozen sources; verify hashes, ZIP integrity, 111 AC IDs; create manifest and conflict log | — |
| T01 | Foundation | Scaffold frontend/backend/tests, shared contracts, pinned lockfile, env example, same-origin proxy, lint/typecheck/build/test CI smoke; clean install | T00 |
| T02 | Foundation | Audit 45 questions and 107 assets, semantic answer/voice mapping, rights ledger; quarantine unresolved assets from public release | T00 |
| T03 | W01 | SQLite migration/seed/repositories, constraints, parameterized queries, transaction and restart tests | T01 |
| T04 | W01 | GET roster and POST progress; validation, known archived IDs, duplicate identical vs conflicting payload, lost ack tests | T03 |
| T05 | W01 | Coin snapshot API §16: atomic aggregate/receipts, bounds, no-store, throttle, public minimization; COIN-09/10 | T03 |
| T06 | W02 | PIN scrypt, persistent throttle, opaque session, cookie/CSRF/origin, expiry/revocation, direct negative API tests | T03 |
| T07 | W02 | Protected CRUD/archive/restore/report, version conflicts, immutable history, metrics, logout/lock service | T06 |
| T08 | W03 | Typed content adapter, stable option IDs, validate all 45 items and descriptors; activity registry and guided cards | T01,T02 |
| T09 | W03 | Session state, count/review/resume, scoring/reward, fresh try again, exit/save guards; deterministic tests | T08 |
| T10 | W04 | IndexedDB v2 migration, atomic commit, immutable retry, cache and offline loaded assets; reload and failure tests | T01,T04,T09 |
| T11 | W04 | Sync worker, timeout/backoff, idempotency, archived late sync, blocked errors, reconnect; real browser tests | T10 |
| T12 | W04 | Coin projection/cache/Web Locks, stale/unknown fallback, cross-tab and two-device tests; all COIN cases | T05,T11 |
| T13 | W05 | v8.9 tokens/CSS/assets and shared components; S01–S10, responsive, keyboard/dialog states; screenshots | T01,T02 |
| T14 | W05 | AudioController, preferences, DF01 ordering, replay/cancellation, local assets and failure tests | T09,T13 |
| T15 | W05 | Wire real learning, progress, coins and teacher flows; default Students; no mocks; end-to-end smoke | T07,T12,T13,T14 |
| T16 | All | Full verification matrix, fault injection, concurrency, security, visual/accessibility, performance 180 samples, extension experiment | T15 |
| T17 | All | Independent review, fix findings, regression, clean clone/reproducibility, release evidence | T16 |
| T18 | Lead | Human release approval and reference tag; generate five kits from actual code | T17 |
| T19 | Team | Guided implementation/review/testing and actual contribution log, merge develop, full regression | T18 |
| T20 | Team | Demo, presentation, Report 2, rights/scope/access checks, final submission | T19 |

## Open contract and release checks
- DF05 >500 IDs: frozen behavior is stale/unknown, not pagination. Test 500/501 and disclose long-lived refresh limitation. Do not invent pruning or multi-snapshot merging. Escalate if a change is necessary.
- Web Locks unavailable: frozen safe fallback, no fresh reconciliation. Test it. Serialize roster and coin refresh as §16; no nested locks.
- Audio §7 DF01 overrides older voice-first ordering for meaningful feedback; verify actual asset mapping and no duplicate celebration.
- Check historical wording against latest normative sections before implementation; log ambiguity and ask only if material.
- Lecturer CP02 scope and AI-assisted work policy, asset licenses, representative learner evaluation consent, deployment HTTPS and actual team dates remain open. No public release until required permissions cleared. If content/rights unavailable, use test-only fixtures, not silent visual substitution.

## Reference track checkpoint

| Tasks | State | Evidence |
|---|---|---|
| T00 | Source extraction and engineering ID count verified | source-sha256.txt and acceptance-matrix.csv |
| T01 | Scaffold and clean clone build, lint and automated tests executed. Hosted CI and npm workspace separation pending. | foundation and REFERENCE-REPORT.md |
| T02 | File hashes and reference mapping verified. Manual content/audio evaluation and asset rights remain open. | ASSET-LICENSING.md |
| T03-T05 | Implemented and directly tested on SQLite and HTTP. Extended legacy, throttle and concurrency cases remain. | reference/backend; server/app.test.ts |
| T06-T07 | Server and UI implemented. Login, individual expiry, CSRF, replay and CRUD paths exercised. Full CP02 matrix and independent review remain. | reference/teacher-portal and reference/ui-audio |
| T08-T09 | Implemented and tested on the study flow. Full manual educational audit remains. | reference/learning |
| T10-T12 | Implemented. Browser tests pass offline completion, real save failure, lost acknowledgement, concurrent tabs and absent Web Locks. Full offline/reconciliation matrix remains. | reference/progress; tests/e2e/workflows.spec.ts |
| T13-T15 | Integrated learner and teacher UI, persistence and audio. Visual fidelity, accessibility and acoustic evaluation remain partial. | reference/ui-audio; tests/e2e |
| T16-T17 | Verification in progress. Current status and release blockers are in REFERENCE-REPORT.md. | acceptance-matrix.csv |
| T18 | Five member kits drafted from real commit ranges. Release approval and tag pending. | ../member-kits |
| T19-T20 | Team replication and course submission are outside this local reference execution. | DEVELOPMENT_PLAN.md |
