# Screen specification — v2.0
Reference: reference.html, route numbers 0–5. S01–S10 are design identifiers, not URL paths.

| Screen | Layout / required states |
|---|---|
| S01 Welcome (0) | Sky, left welcome speech panel, right grounded hero, Start Learning, Teacher Portal, sound controls. |
| S02 Student Selection (1) | Sky, heading Who is learning today?, dynamic active roster, avatar/name/coins. Empty, loading, cached roster and failure states follow prior handoff. |
| S03 Activity Selection (2) | Lavender with peripheral blocks; identity strip above heading; three covers and Play; Home and Change Student. |
| S04 Learning / Practice (3) | Lavender sparse flat decoration, centered white lesson, no hero. Preparation, learn, practice, hint, solved, review/resume, exit and save/error states. |
| S05 Completion (4) | Sky; hero left, star/ribbon and reward right; earned and total coins together; three actions. Only after successful local commit. |
| S06 Reports (5) | Lavender, student selector including archived history, attempts/average score/total points, history table; empty/error/loading. |
| S07 PIN (5) | Lavender with peripheral clusters; six-digit PIN, show/hide, online-only notice, generic errors and retry handling. |
| S08 Students (5) | Protected default tab per approved prior handoff; active/archived filter, Add, Edit, Archive/Restore. |
| S09 Profile form | Shared add/edit dialog, name and five avatars, validation and recoverable errors. |
| S10 Archive confirmation | Explicit confirmation, history retained, cancel and error states. |

## Responsive contract
Desktop/tablet: preserve accepted 16:9 composition where feasible; use 1024x768, 1366x768, 1920x1080 verification. Narrow layouts follow exact CSS cascade (800, 650, 600px breakpoints). At <=600px header logo occupies its own row, controls two equal columns, 48px min height; activity identity wraps; roster two columns; activity cards stack. Completion star/ribbon above hero, hero grounded on raised grass, reward then stacked actions; background auto 68%, center 0, grass #a8cf79. Do not regenerate scenery. Verify 360/390/430px and long names/totals. Allow vertical scrolling; no clipped content or horizontal overflow except report table. Reduced motion must retain visible final states.

Prototype default Reports conflicts with approved Students default: implement Students unless engineering explicitly changes baseline. Production loading, offline, saving and authentication states are not demonstrated by the reference.
