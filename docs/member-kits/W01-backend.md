# W01 Backend and database

Base `0a77c99`, head `353c3c1`, integration `ec21fcb`. Run `git diff 0a77c99..353c3c1`. Start with the shared result and roster contracts on foundation.

- `server/database.ts` migrates and seeds the four SQLite tables, stores immutable progress, and reads totals and receipts in one transaction.
- `server/app.ts` mounts public routes from `server/api/progress.ts`, which validates and bounds roster, submission and coin snapshot requests. Replay compares the submitted result against the stored result and conflicts on a changed payload.
- `server/app.test.ts` exercises five seeds, archived late sync, restart, idempotent replay, conflicts and the 500/501 receipt limit against real SQLite and HTTP.

Run `npm test -- -t "public progress and coin APIs"`. The tests exercise real SQLite and loopback HTTP. Review legacy migration backup, rate limiting, malformed clients and concurrent processes separately. Confirm public result and snapshot responses expose only fields permitted by section 16 of the system design.

## Release-readiness handoff

The final branch keeps database migrations and SQL in server/database.ts. Trace a roster GET and an idempotent progress POST from server/app.ts into server/api/progress.ts. Run npm test before demonstrating a 201 followed by a matching 200. Existing schema and archived student history are preserved.
