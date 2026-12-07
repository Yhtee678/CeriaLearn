# Development kickoff — P0 / frozen v1.5
Status: ready for planning; no repository or code created.

## P0 task backlog
| ID | Task | Exit evidence |
|---|---|---|
| P0-01 | Establish repository and import frozen docs plus original v8.9 handoff | commit and source manifest |
| P0-02 | Scaffold React/TS and Express/TS, SQLite driver, npm lockfile; select supported Node LTS | clean install/build |
| P0-03 | Configure lint, typecheck, unit/integration and browser test runners | CI smoke run |
| P0-04 | Define env template, fictional seed, same-origin dev proxy and HTTPS deployment plan | README and secret scan |
| P0-05 | Audit 45 questions, assets and licensing; track unresolved items | review log |
| P0-06 | Assign five workstream owners, review partners and dates | team-approved task board |
| P0-07 | Confirm lecturer CP02 scope and release rights | written confirmation or documented blocker |

Suggested tooling (not mandated): Vite, npm workspaces, Vitest, Supertest, Playwright; pin versions after compatibility check. No new application framework.

## Definition of done
Each task has requirement IDs, implementation diff, tests with actual results, evidence path and reviewer. No mocked production authentication or persistence. No unapproved scope changes. Keep reference HTML outside deployed assets. P1/P3 may begin after scaffold and contracts are reviewed; release remains blocked by unresolved rights/scope.

## DF05 verification backlog
COIN-01 empty roster/zero known total; COIN-02 offline commit; COIN-03 lost ack then snapshot; COIN-04 duplicate submission; COIN-05 two devices; COIN-06 concurrent tabs and stale responses; COIN-07 archive/restore; COIN-08 missing/corrupt cache; COIN-09 500/501 IDs and malformed UUIDs; COIN-10 public response minimization/throttle; COIN-11 unavailable Web Locks; COIN-12 profile-only refresh and reload. All Not Tested. Map to AC-FR05-06, AC-FR06-09 and QA04/05.

## Agent start instruction
Read requirements-baseline.md, system-design.md (later normative amendments prevail), implementation-plan.md, this file and final-uiux-design. Use original UIUX ZIP for assets. Start P0 only, report actual commands/results and blockers; do not invent tests or change frozen design.
