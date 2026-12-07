# Reference implementation checkpoint

- T00 source import recorded in source-sha256.txt. All three ZIPs extracted successfully. The engineering matrix contains 111 unique IDs. Design sources are under the ignored .reference directory.
- T01 pinned dependencies installed on Node 24.14.0 and npm 11.9.0. TypeScript and Vite scaffold build passed (exit 0); Vite required execution outside the sandbox to spawn esbuild. Lint, test smoke, workspace separation and CI remain pending.
- T02 verified 107 asset sizes and SHA-256 hashes and 45 question mappings (nine types, five each), including unique exact correct answers and existence of referenced assets. Semantic and spoken-audio review remain pending. Asset rights are open. Keep unresolved binaries inside ignored .reference.
- T03-T20 pending. Follow TASKS.md and VERIFICATION.md. No release candidate or tag exists.

- W01 T03-T05 initial implementation is on reference/backend. Node 24 built-in SQLite supplies the database driver. npm.cmd run typecheck and npm.cmd test exited 0 (2 real SQLite/HTTP tests). Covered duplicate/conflict, bounds, archive late sync and restart. Legacy migration, concurrency and throttle still need dedicated evidence. Active branch base: 0a77c99.

- W02 server-side login, session, throttling, CSRF, roster management and protected histories implemented on reference/teacher-portal. Typecheck and 3 integration tests passed. Teacher UI wiring, expiry/concurrency tests, production HTTPS and rotation verification are pending.

- W03 content and session logic implemented on reference/learning. Typecheck and five total tests passed. Tested balanced question selection, stable answers, count/review, first-answer scoring, retry with same immutable result and fresh attempt. Asset preload and persistence are injected and require live browser integration.

- W04 IndexedDB v2, sync worker and cross-tab Web Locks/coin snapshot implementation on reference/progress. Typecheck and six total tests passed, including coin projection. Browser storage, failure injection and cross-tab tests are pending.

- W05 integrated UI and audio includes the approved visual assets from the local handoff, real learner and teacher flows, optional local audio, and honest progress status. Browser checks passed three activities, offline completion, save failure/retry, lost acknowledgement, teacher archive/restore, concurrent tabs, unavailable Web Locks, and six welcome/roster viewports. A separate one-worker Chromium compositor capture passed 180 correct-feedback paint samples on the pre-final dependency lock.
- P6 in progress. Run exact-commit build, lint, unit/API tests, browser regression, security audit and collect evidence. External approvals and independent review are release gates. No release tag or push authorized.
