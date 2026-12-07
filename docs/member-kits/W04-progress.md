# W04 Progress and offline synchronization

Base `d478b96`, head `e890ee8`, integration `75061ac`. Run `git diff d478b96..e890ee8`. Requires W01 progress and coin APIs and the W03 recorder interface.

- `client/progress/store.ts` implements the IndexedDB v2 upgrade, atomic pending commit, retry metadata and roster/snapshot cache.
- `client/progress/manager.ts` coordinates queue scans, backoff, Web Locks and reconciliation from receipts. A missing aggregate is unknown. The network timeout in `client/progress/api.ts` is five seconds per request.
- Run `npm test -- -t "lost acknowledgement"`, then build and run `npm run test:e2e -- --grep "offline result|save failure|concurrent attempts|without Web Locks"`. These cases passed before final regression. Check separate device races, blocked queue records, cache corruption and offline reload boundaries before signing off the full DF05 scenario set.

## Release-readiness handoff

ProgressManager coordinates IndexedDB and same-origin Web Locks. Request validation is in `client/progress/api.ts`, coin projection in `client/progress/coins.ts`, and record transactions in `client/progress/store.ts`. A queued operation cancels its lock request after six seconds. An operation that acquires the lock runs to completion under the existing transaction and network rules. A completion timeout shows Retry Save and retains the same result. A background sync timeout leaves the record pending, and the queue checks again after two seconds. Use `npm run test:e2e -- --grep "already-held|lock timeout" --workers=1` to demonstrate both paths. The outage/reload regression compares receipts and totals in a separate browser context.
