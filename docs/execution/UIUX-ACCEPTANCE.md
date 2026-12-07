# Consolidated UI/UX acceptance criteria
All formal checks NOT TESTED; requester accepted prototype appearance/interaction only. Record viewport/device, steps, expected/actual, evidence, result. Engineering retains all baseline tests; this checklist does not replace them.

| ID | Expected result |
|---|---|
| UX-C01 | Welcome and roster preserve visual hierarchy, original assets, clear child/teacher entry; active roster selection, loading/empty/stale/no-cache/error states correct. |
| UX-C02 | Activity selection offers exactly three activities, correct identity, covers, accessible labels and duplicate-start prevention. |
| UX-C03 | Preparation selects five distinct questions 2/2/1, stable options, essential visual failure retry; optional audio failure nonblocking. |
| UX-C04 | All 45 definitions and nine templates match CP01 matrix; three distinct options, unambiguous correct answer, consistent visuals. |
| UX-C05 | Colour cards teach named swatch and example; all three colour types and specific hints correct. |
| UX-C06 | Number cards ascending selected concepts; live count, word and labels agree, valid taps only, example after count, reset; all three number types correct. |
| UX-C07 | Picture cards pair image/word; all three picture types and hints correct. |
| UX-C08 | Guided cards unscored; Previous/Next/Skip, replay, progress and review/resume preserve practice state. |
| UX-C09 | Incorrect supportive feedback, stable options, correct locks, manual Next/Finish; first-response score only; visual feedback <=100ms. |
| UX-C10 | Exit cancel preserves state; confirm discards unfinished; save blocks exit; failure retry same result or explicit discard. |
| UX-C11 | Completion after local commit only, correct reward, Try Again distinct result, no duplicate points; personal totals and synchronized reports reconcile. |
| UX-C12 | Teacher PIN protects direct access, leading zeros, mask/show, invalid/throttle/offline/error; lock/logout/expiry clear protected content. |
| UX-C13 | Reports opens after successful teacher authentication. Students remains available with active/archived list, add/edit validation, five avatars, archive/restore confirmation, history retained. |
| UX-C14 | Teacher mutations pending/error/conflict never false success; draft preserved on recoverable error, cleared on lock. |
| UX-C15 | Reports active/archived selection, synchronized metrics/history, loading/empty/error distinct; no pending local records or fabricated data. |
| UX-C16 | Audio defaults, independent gains, mute/replay, settings preserve state, storage/hidden/error/offline fallback. |
| UX-C17 | Continuous allowed BGM, silent teacher, no game Pop, Wood Tap, feedback SFX before voice, jingle once. |
| UX-C18 | All screens 1024×768, 1366×768, 1920×1080; also accepted phone layout 360/390/430 widths; no clipping, long labels/totals fit, grounded hero. |
| UX-C19 | Keyboard/touch, visible focus, labels, dialog trap/restoration, 48px primary targets, contrast 4.5:1 normal/3:1 large and controls, non-colour-only feedback. |
| UX-C20 | Reduced motion, no lesson clouds, no forced sound/timer/flashing, no animation-gated controls. |
| UX-C21 | Loaded learning offline, truthful pending/synced/blocked, teacher offline lock, no real student data or credential screenshots. |
| UX-C22 | Representative learner and target-device evaluation recorded; no clinical efficacy or mastery claims. |

Prior CP02/CP03 criteria and DF-specific checks retained in appendix for traceability.

## Production navigation amendment

Successful teacher authentication opens Reports. The Students tab remains available for roster management. This approved amendment supersedes the Students default in the frozen engineering documents. The existing session, logout, and reporting contracts continue to apply.
