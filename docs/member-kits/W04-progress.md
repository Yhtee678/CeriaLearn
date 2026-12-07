# W04 Progress and offline synchronization

Base `d478b96`, head `e890ee8`, integration `75061ac`. Run `git diff d478b96..e890ee8`. Requires W01 progress and coin APIs and the W03 recorder interface.

- `client/progress/store.ts` implements the IndexedDB v2 upgrade, atomic pending commit, retry metadata and roster/snapshot cache.
- `client/progress/manager.ts` coordinates queue scans, five-second timeout, backoff, Web Locks and reconciliation from receipts. Treat a missing aggregate as unknown.
- Run `npm test -- -t "lost acknowledgement"`, then build and run `npm run test:e2e -- --grep "offline result|save failure|concurrent attempts|without Web Locks"`. These cases passed before final regression. Check separate device races, blocked queue records, cache corruption and offline reload boundaries before signing off the full DF05 scenario set.
