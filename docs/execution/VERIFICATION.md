# Verification and reference release gates
The [acceptance matrix](acceptance-matrix.csv) records the current status and evidence for each criterion. It started with all criteria untested. Map the 111 engineering criteria and the UX-F01–15, LC-T01–10, CP02-T01–14, AU-T01–10, COIN-01–12 and DF01–07 scenarios to the tests that actually exercise them. Status values are PASS, FAIL, BLOCKED and NOT TESTED. Partial evidence belongs in the row with the remaining gap. Manual checks require actual observation. Save raw output, screenshots, traces, environment and timestamps. Redact secrets before recording evidence.

| Gate | Required evidence |
|---|---|
| G01 Functionality | All 9 FR and 111 AC mapped; all mandatory executable checks pass; real complete child/teacher flows |
| G02 Architecture | Four modules, approved dependencies, contracts unchanged; Shape extension experiment on separate branch, no reward/progress/portal modifications, 100% existing regression |
| G03 Integrity | Real SQLite/IndexedDB, atomic local commit, no lost/duplicate records, correct statuses, archive late sync, COIN-01–12 including lost ack and concurrent tabs/devices |
| G04 Security | Direct unauthorized API negative tests, session expiry/replay/logout, CSRF, throttling, injection, HTTPS cookies, secret scan; fictional profiles only |
| G05 Visual fidelity | Compare v8.9 reference screenshots with implementation at 1024x768,1366x768,1920x1080 and 360/390/430 portrait widths; dynamic roster, long names, large totals, dialogs/errors; record differences |
| G06 Quality | QA01 accessibility incl keyboard/focus/48px targets/contrast/reduced motion; QA02 extension; QA03 180 visual samples all ≤100ms (30 per activity/network combination), actual paint evidence, median/P95/max/pass rate, separate audio latency and sound-on coverage; QA04 offline fault injection; QA05 security |
| G07 Maintainability | Clean typecheck/lint/build, review findings resolved, no known critical/high bugs, no placeholder production logic |
| G08 Reproducibility | Clean clone/install/migrate/seed/run/test; CI actual pass; same-origin HTTPS test; README; rights and scope approval; documented residual limitations |

## Test execution
Unit: scoring, reward, selection, count, review/resume, audio policy, projection. Integration: real temporary SQLite and API; IndexedDB browser migration/commit; session/throttle. E2E: all activities, offline after assets loaded, failed save retry, reconnect, lost acknowledgement, two browser contexts/devices, archive/restore, teacher lock/back. Fault injection must actually fail requests or storage; do not simulate success. Measure visual paint using browser trace rather than merely event/rAF timing; audio media event is not acoustic onset. Record target hardware/browser. Test extension in separate branch, do not ship Shape. Manual: content semantics, pronunciation, audio audition, visual comparison, accessibility; representative learner evaluation only with appropriate consent; otherwise NOT TESTED and disclose. No clinical claims.

## Release procedure
Run full suite on exact candidate commit. Independent reviewer uses fresh context and actual code/test evidence, checks failure modes and weak tests; human may perform review if separate agent unavailable. Fix confirmed findings and rerun affected and full regression. Any failed mandatory gate or known critical/high issue blocks tag. Missing mandatory evidence is not a pass. Optional/unavailable human evaluation must be disclosed and accepted by human only where assignment permits. Human approves tag v1.0.0-reference; record SHA, commands, matrix, known limitations and member kits. Final team version repeats gates after integration. No fabricated test results or contributions.
