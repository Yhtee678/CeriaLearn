# W04 Progress and offline synchronization

Base `d478b96`, head `e890ee8`, integration `75061ac`. Run `git diff d478b96..e890ee8`. Requires W01 progress and coin APIs and the W03 recorder interface.

- `client/progress/store.ts` implements the IndexedDB v2 upgrade, atomic pending commit, retry metadata and roster/snapshot cache.
- `client/progress/manager.ts` coordinates queue scans, five-second timeout, backoff, Web Locks and reconciliation from receipts. Treat a missing aggregate as unknown.
- Run `npm test -- -t "lost acknowledgement"`, then build and run `npm run test:e2e -- --grep "offline result|save failure|concurrent attempts|without Web Locks"`. These cases passed before final regression. Check separate device races, blocked queue records, cache corruption and offline reload boundaries before signing off the full DF05 scenario set.

## Release-readiness handoff

ProgressManager coordinates IndexedDB and same-origin Web Locks. Request validation is in client/progress/api.ts, coin projection in coins.ts, and record transactions in store.ts. Demonstrate two locally saved results surviving a backend outage and reload. After restoring the backend, compare receipt IDs and totals in an independent browser context. A queued commit can wait for an in-flight reconciliation lock.
