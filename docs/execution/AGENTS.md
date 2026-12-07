# CeriaLearn — agent operating instructions
Implement the complete verified reference system, not a mock or MVP. One primary agent owns all five workstreams. Continue autonomously through P0–P6; the older kickoff instruction to stop after P0 is superseded for execution only. Do not start member replication or publish a release without human approval.

## Read first
Extract Engineering v1.5 Frozen into docs/baseline and Final UIUX Handoff v2.0 into a private reference directory. Read requirements-baseline, system-design, implementation-plan, development-kickoff, audio-behaviour-specification, learning-content-specification and final-design-impact-review; read all final design specifications and inspect reference.html/CSS, raw bank and manifest. Latest normative amendments prevail: system design §16 over §15.1, §15 over older session/content descriptions, audio §7 over earlier playback ordering. v8.9 governs visual design; engineering governs real persistence/security (Students default). Preserve source files unchanged. Record conflicts in TASKS; do not silently resolve material conflicts.

## Execution rules
- Follow DEVELOPMENT_PLAN.md and TASKS.md; maintain status and evidence as work proceeds. No routine approval stops. Escalate only scope/architecture changes, unresolved material contract conflicts, unavailable credentials/rights, destructive actions or release blockers. Continue independent safe work.
- React/TS, Express/TS, SQLite, IndexedDB; use Vite, npm workspaces, Vitest, Supertest, Playwright as proposed defaults after compatibility check. Pin supported Node LTS and dependencies; no new framework or services without approval.
- Real backend verification, persistence and sync; no demo PIN, mock production APIs, hidden fallback seed, hardcoded totals or simulated tests. Test doubles allowed only in tests. Fictional profiles only. No secrets or personal data in Git/evidence.
- Preserve four modules, three activities, 45 questions, scoring, 12 API operations, four SQLite tables and two IndexedDB stores. No new scope. Preserve immutable ActivityResult. Do not deploy reference HTML or unused/unlicensed assets.
- Implement in small coherent commits on actual reference branches. Never impersonate members or fabricate authorship, commits, tests, timings or approvals. Do not push/publish without authorization.
- Run targeted tests per task, full regression at integration checkpoints; record command, exit code, actual result, commit and evidence. Never weaken tests to make them pass. Fix root causes, not cosmetic symptoms. Keep working tree clean at checkpoints.
- No claim of zero bugs, clinical effectiveness or production readiness. Release only against VERIFICATION.md. Independent review must actually occur; a self-review is not independent.
