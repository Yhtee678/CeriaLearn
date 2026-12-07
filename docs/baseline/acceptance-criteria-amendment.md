# CP03 — Approved Acceptance Criteria Amendment
Version 1.0 | 2026-12-06 | AD01–AD06 approved; integrated v1.3

Source: CP02 v1.2 requirements-baseline.md, system-design.md, learning-content-specification.md, ui-ux-handoff.md and delivery-plan.md. Preserve all existing 92 criteria and IDs; the following criteria are integrated. No FR or QA additions.

| ID | Acceptance criterion | Test |
|---|---|---|
| AC-FR04-08 | Fresh or invalid preferences default master sound and BGM off; master off stops all channels and replay cannot bypass mute. | AU-T01 |
| AC-FR04-09 | BGM, voice and SFX gains independently adjustable 0–100%; zero silences only that channel; master toggle preserves values. | AU-T02 |
| AC-FR04-10 | Current-context speaker replay replaces previous voice; existing teaching triggers retained; no stale audio after navigation. | AU-T03 |
| AC-FR04-11 | BGM plays only in Welcome, Student Selection and Activity Selection when explicitly enabled and permitted; prohibited contexts and hidden tabs stop it. | AU-T04 |
| AC-FR04-12 | Click/selection sounds do not duplicate answer feedback; correct/retry remain distinct; optional 2–3 s jingle triggers at most once after successful local completion commit. | AU-T05 |
| AC-FR04-13 | Playback errors, blocked autoplay and missing audio do not block learning, feedback, reward or save/sync. | AU-T06 |
| AC-QA01-08 | Audio controls have accessible labels, keyboard/touch operation, visible values and focus; opening/closing settings preserves session state. | AU-T07 |
| AC-QA01-09 | Preferences persist across reload on same browser/origin; malformed or unavailable storage safely falls back; no student/account association. | AU-T08 |
| AC-QA03-05 | Audio loading/playback is outside visual feedback critical path; existing 180-sample visual target remains unchanged; record separate audio latency and sound-on coverage. | AU-T09 |
| AC-QA04-09 | Loaded learning remains usable offline with retained audio where available; unavailable audio degrades silently to visual learning without losing results. | AU-T10 |

IDs checked against v1.2; all ten added to v1.3. Test all three activities and master/channel combinations; test rapid replay, navigation, tab hide, duplicate finish, local save failure, blocked playback, missing assets, offline transition and corrupt/denied localStorage. Verify no teacher API/schema changes and CP01/CP02 regression. Record actual results, browser/device, network and audio assets. All Not Tested.

## Integration record (approved scope)
- Requirements v1.3: update scope, FR04 optional audio wording, RD07, criteria and traceability; preserve original IDs and QA targets.
- System design v1.3: add AudioController and AudioPreferences under supporting infrastructure; update feedback sequence and package structure; preserve all learning/progress and security contracts.
- UI/UX handoff: append settings, mute/replay, route policy, failure and accessibility states; preserve v7.2 visual direction.
- Delivery plan: demonstrate independent controls, no BGM during learning, muted/offline completion and actual evidence within existing accessibility segment; no extra official deliverable.
- Learning content v1.0 and Report 1 remain immutable; CP03 specification governs playback policy only. No Figma or implementation action until authorized.
