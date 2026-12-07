# CeriaLearn — Requirements Baseline
Version 1.5 FROZEN | CP01, CP02 and CP03 integrated | Approved by project requester on 7 December 2026 | Group 28

## 1. Purpose and constraints
CeriaLearn: A Digital Learning Platform for Children with Special Needs. Implement the Assignment 1 modular client-server architecture for PPDK. Four functional modules: Learning Management, Reward Management, Progress Management, Teacher Portal Management. React/TypeScript, IndexedDB, Node.js/Express, SQLite, HTTP REST/JSON. Supporting infrastructure and shared types are not additional functional modules. This internal baseline records approved elaborations, not new official assignment requirements. Team-wide review and implementation verification remain pending.

## 2. Scope
Actors: Teacher assists profile selection and authenticates to manage profiles and view reports; Child learns without credentials.

In scope: dynamic fictional profiles, teacher PIN authentication, protected reports and archive/restore; Colour Recognition, Number Recognition, Picture Matching; optional guided learning cards, structured practice and question-specific hints; visual and optional audio feedback; device-local audio personalisation; points; completed activity records; local-first persistence and automatic synchronization; teacher reports; tablet and smartboard-oriented web interface.

Out of scope: student authentication, individual teacher accounts, registration, password reset, hard deletion, offline teacher management, parent/admin portals, AI, extra production activities, adaptive difficulty, speech recognition, leaderboard/shop, advanced analytics, real student data, native apps, full offline cold start/reload, incomplete-session restoration and cross-device incomplete-session restoration and general multi-device conflict resolution (profile version checks are in scope).

Workflow: select student → select activity → prepare content → optional Learn → Practise: answer and receive feedback → complete activity → calculate reward → save ActivityResult locally → synchronize → retrieve teacher report.

## 3. Functional requirements and acceptance criteria
### FR01 — Student Profile Selection
The system shall allow an available student profile to be selected before a learning session without student authentication.
- AC-FR01-01: Available profiles display correctly.
- AC-FR01-02: Teacher can select a profile.
- AC-FR01-03: Learning cannot begin without a selected profile.
- AC-FR01-04: Completed records belong to the correct student.

- AC-FR01-05: Fresh list contains only active profiles; successful empty list replaces cache.
- AC-FR01-06: Network/5xx failure may use explicitly stale last-known list; no cache means no start.
- AC-FR01-07: Reconnect and new online session refresh roster; archived selection invalidated for future sessions without interrupting started session.

### FR02 — Activity Selection
The system shall allow children to browse and select available learning activities.
- AC-FR02-01: All three activity types are selectable.
- AC-FR02-02: Selection opens the corresponding session.
- AC-FR02-03: Selected student remains associated with the session.

### FR03 — Interactive Learning
The system shall provide Colour Recognition, Number Recognition and Picture Matching through interactive visual and touch-friendly practice, optional guided learning cards and approved content variants.
- AC-FR03-01: Each activity displays valid questions and options.
- AC-FR03-02: Answers can be selected using touch or mouse.
- AC-FR03-03: Correct and incorrect answers are evaluated accurately.
- AC-FR03-04: Completion and final score follow RD03–RD05.
- AC-FR03-05: All three activities can be completed independently.
- AC-FR03-06: Each activity has 15 valid predefined questions, five per approved type (45 total), three distinct options and one correct answer.
- AC-FR03-07: Each session selects five distinct questions in 2/2/1 type order; options remain stable during retries.
- AC-FR03-08: Learning cards cover selected practice concepts, support back/next/skip and do not affect score, reward or persistence.

### FR04 — Immediate Feedback
The system shall provide immediate visual feedback and optional audio feedback after an answer, including question-specific supportive hints after incorrect answers. Optional audio personalisation shall follow RD07 and audio-behaviour-specification.md v1.1.
- AC-FR04-01: Correct answers trigger positive visual feedback.
- AC-FR04-02: Incorrect answers trigger supportive visual feedback.
- AC-FR04-03: Feedback does not require a backend response.
- AC-FR04-04: Audio can be enabled or disabled.
- AC-FR04-05: Disabling audio does not affect visual feedback or learning.
- AC-FR04-06: Incorrect answers display question-specific guidance and allow retry; corrected answers do not increase first-attempt score.
- AC-FR04-07: Loaded learning cards, questions and hints remain visually usable without network or audio.
- AC-FR04-08: Fresh or invalid preferences default master sound and BGM off; master off stops all channels and replay cannot bypass mute.
- AC-FR04-09: BGM, voice and SFX gains independently adjustable 0–100%; zero silences only that channel; master toggle preserves values.
- AC-FR04-10: Current-context speaker replay replaces previous voice; existing teaching triggers retained; no stale audio after navigation.
- AC-FR04-11: BGM plays only in Welcome, Student Selection and Activity Selection when explicitly enabled and permitted; prohibited contexts and hidden tabs stop it.
- AC-FR04-12: Click/selection sounds do not duplicate answer feedback; correct/retry remain distinct; optional 2–3 s jingle triggers at most once after successful local completion commit.
- AC-FR04-13: Playback errors, blocked autoplay and missing audio do not block learning, feedback, reward or save/sync.

### FR05 — Reward Management
The system shall calculate and award points when a child completes an activity.
- AC-FR05-01: Points calculated at completion.
- AC-FR05-02: Points follow RD06.
- AC-FR05-03: Earned points displayed to child.
- AC-FR05-04: Points included in ActivityResult.
- AC-FR05-05: No duplicate reward for the same completed attempt.

### FR06 — Progress Recording and Synchronization
The system shall record completed results locally and synchronize them when backend connectivity is available.
- AC-FR06-01: IndexedDB persistence precedes synchronization.
- AC-FR06-02: Newly saved records are PENDING.
- AC-FR06-03: Online records synchronize successfully.
- AC-FR06-04: Records remain locally available when synchronization fails.
- AC-FR06-05: Pending records retried when connectivity returns.
- AC-FR06-06: SYNCED only after successful backend confirmation.
- AC-FR06-07: Repeated synchronization creates no duplicate backend records.

- AC-FR06-08: Valid results for known archived IDs synchronize without loss or duplicates; unknown IDs remain blocked pending.

### FR07 — Teacher Monitoring and Reports
The system shall allow authenticated teachers to view synchronized activity history and reports for active or archived students.
- AC-FR07-01: Teacher can retrieve report for selected student.
- AC-FR07-02: Completed attempt count is accurate.
- AC-FR07-03: Average score percentage follows RD09.
- AC-FR07-04: Total points match synchronized records.
- AC-FR07-05: Unsynchronized local records excluded.
- AC-FR07-06: Newly synchronized records appear upon subsequent report retrieval.
- AC-FR07-07: Teacher can view individual synchronized activity records and scores for the selected student (previously approved clarification).

- AC-FR07-08: All report reads require valid teacher session; archived history remains accessible.
- AC-FR07-09: Protected report state cleared on lock/logout/expiry/offline; no persistent report cache.

### FR08 — Teacher Access Control
The system shall verify a configured teacher PIN, establish and manage server-side sessions and protect teacher functions and APIs.
- AC-FR08-01: Valid six-digit PIN establishes a session; invalid or malformed PIN does not.
- AC-FR08-02: Missing, expired or revoked sessions cannot access any protected operation.
- AC-FR08-03: Per-IP and global login throttling returns 429 and Retry-After.
- AC-FR08-04: Idle and absolute expiry enforced on server; lock/logout revoke current session when online.
- AC-FR08-05: Protected mutations reject invalid origin or CSRF token.
- AC-FR08-06: Offline portal hides protected content; no offline unlock or mutation; reconnect requires explicit PIN and pending logout handling.
- AC-FR08-07: PIN and session token never exposed in client storage, logs or source; cookie is HttpOnly, SameSite Strict and Secure on HTTPS.

### FR09 — Student Profile Management
The system shall allow authenticated teachers to create, list, edit, archive and restore fictional profiles while retaining learning records.
- AC-FR09-01: Valid name and allowlisted avatar create a stable unique server ID.
- AC-FR09-02: Invalid name/avatar rejected; duplicate names allowed.
- AC-FR09-03: Active and archived lists are retrievable and distinguishable.
- AC-FR09-04: Edit preserves ID, results and points.
- AC-FR09-05: Archive removes profile from fresh learning lists without deleting history.
- AC-FR09-06: Restore returns profile to fresh active lists.
- AC-FR09-07: Stale conflicting version returns 409 without overwrite.
- AC-FR09-08: Failed or uncertain mutation never falsely reports success; reload reconciles server state.
- AC-FR09-09: No hard-delete operation; seed/restart preserves edits and archives.

## 4. Quality attributes
### QA01 — Usability / Accessibility
Scenario: Child (source) interacts with a learning activity (stimulus) on tablet/smartboard during a normal session (environment); learning UI (artifact) provides clear instructions, accessible controls and understandable feedback (response), meeting the following measures.
- AC-QA01-01: Primary touch targets at least 48 × 48 CSS px.
- AC-QA01-02: Normal text contrast at least 4.5:1.
- AC-QA01-03: Large text contrast at least 3:1.
- AC-QA01-04: Feedback not dependent on colour alone.
- AC-QA01-05: Audio can be disabled.
- AC-QA01-06: No horizontal overflow at supported tablet viewport.
- AC-QA01-07: All three activities completable using touch input.
- AC-QA01-08: Audio controls have accessible labels, keyboard/touch operation, visible values and focus; opening/closing settings preserves session state.
- AC-QA01-09: Preferences persist across reload on same browser/origin; malformed or unavailable storage safely falls back; no student/account association.
Evidence: screenshots, contrast/target measurements, manual interaction checklist. These are project-specific targets, not proof of full accessibility compliance or suitability for all children.

### QA02 — Modularity / Extensibility
Scenario: Developer adds an activity to the working prototype; Learning Management integrates it through Activity abstraction while unrelated modules remain unchanged and existing regression tests pass.
- AC-QA02-01: Three existing activity classes inherit from Activity.
- AC-QA02-02: One new activity type successfully integrated in experiment.
- AC-QA02-03: Zero required modifications to Reward Management.
- AC-QA02-04: Zero required modifications to Progress Management.
- AC-QA02-05: Zero required modifications to Teacher Portal Management.
- AC-QA02-06: 100% of existing regression tests pass after extension.
Evidence: experimental Shape Recognition branch, Git diff, class design, test results. Necessary Learning registration/UI changes allowed; experimental activity excluded from production scope.

### QA03 — Performance
Scenario: Child submits an answer in an online or offline loaded session; Learning Management evaluates locally and displays feedback without waiting for backend communication.
- AC-QA03-01: Visual feedback latency ≤100 ms for all measured samples.
- AC-QA03-02: Zero backend requests required for answer evaluation.
- AC-QA03-03: Offline answer evaluation functional.
- AC-QA03-04: Audio latency measured and reported separately.
- AC-QA03-05: Audio loading/playback is outside visual feedback critical path; existing 180-sample visual target remains unchanged; record separate audio latency and sound-on coverage.
Measure input to visible feedback, not merely evaluation function duration. 30 answers per activity per network condition (five correct and five incorrect per question type; include visible hint paint); 3 activities × 2 conditions × 30 = 180 measurements. Report median, P95, maximum and pass rate, environment and raw measurements. Exact instrumentation to be designed; no results yet.

### QA04 — Offline Resilience
Scenario: Network interruption occurs during an already loaded learning activity; Learning and Progress Management continue local learning, preserve completed results and retry synchronization upon recovery.
- AC-QA04-01: Activity continues after disconnection.
- AC-QA04-02: Feedback remains functional.
- AC-QA04-03: Reward calculation remains functional.
- AC-QA04-04: 100% of completed offline test results saved locally.
- AC-QA04-05: 100% of valid pending test records synchronized after recovery.
- AC-QA04-06: Zero lost completed test records.
- AC-QA04-07: Zero duplicate backend records.
- AC-QA04-08: Zero incorrect synchronization statuses.
- AC-QA04-09: Loaded learning remains usable offline with retained audio where available; unavailable audio degrades silently to visual learning without losing results.
Evidence: IndexedDB, SQLite, network logs and test results. No guarantee of full offline reload or protection against storage deletion.

### QA05 — Security
Scenario: Unauthorized caller requests teacher data or mutation during normal operation; server denies access without disclosure or mutation.
- AC-QA05-01: All unauthorized protected requests in defined suite denied with no disclosure or mutation.
- AC-QA05-02: Authorized requests succeed; expiry and revoked-token replay denied.
- AC-QA05-03: Login throttling and CSRF checks pass defined tests.
- AC-QA05-04: Secret exposure checks and HTTPS cookie checks pass.
Evidence: redacted API traces, database before/after, cookie attributes, security test logs. No student identity or score authenticity guarantee.

## 5. Business rules
| ID | Rule |
|---|---|
| BR01 | Each learning session belongs to one selected student. |
| BR02 | Each completed attempt belongs to one student and one activity type. |
| BR03 | ActivityResult created upon activity completion. |
| BR04 | Score must be within valid scoring range. |
| BR05 | Points follow a consistent reward rule. |
| BR06 | Each completed attempt has a unique attempt identifier. |
| BR07 | Completed results stored locally before synchronization. |
| BR08 | Records remain PENDING until backend confirmation. |
| BR09 | Retrying an attempt must not create duplicate records. |
| BR10 | Teacher reports use synchronized backend records only. |
| BR11 | Total points equal sum of points from relevant synchronized attempts. |
| BR12 | Use fictional student profiles and learning records. |

| BR13 | Stable student IDs never reused; archive retains history. |
| BR14 | Fresh learning list includes active profiles only; stale offline selection explicitly indicated. |
| BR15 | Valid results for known archived IDs accepted; unknown IDs blocked pending. |
| BR16 | Teacher management and reports require online valid session; no persistent protected cache. |
| BR17 | Profile writes use version checks; server timestamps authoritative. |

## 6. Approved requirement decisions
### RD01 — Student Profiles
Five fictional initial seed profiles; teacher-managed dynamic roster with stable IDs, displayName and avatar. No student accounts.
### RD02 — Activity Content
Three visual multiple-choice activity types; three answer options per question; predefined local question banks and bundled assets; one basic difficulty; no time limit. CP01: Colour Recognition covers five colours, Number Recognition covers 1–5 and quantity, Picture Matching covers nine familiar English words. Each has three approved question types and optional guided learning cards. See learning-content-specification.md LC01–LC04 for authoritative content and all 45 definitions.
### RD03 — Session Structure
Five distinct scored questions selected from 15 predefined questions per activity (45 total), five per type; randomly select 2 T01, 2 T02, 1 T03 in that order. Shuffle options once, keep stable during retries. Prepare deduplicated learning cards covering selected concepts before entry; cards are unscored and not persisted. Show learning and practice progress separately.
### RD04 — Answer Handling
Retry until correct, supportive feedback and question-specific hint after every incorrect answer, stable option order, no negative points or time pressure. Manual Next button after correct answer; no automatic advancement.
### RD05 — Scoring
First-attempt accuracy: 1 point for first-attempt correct, 0 otherwise even if corrected later. Score 0–5, maximum 5; percentage = score / maxScore × 100. This measures first responses after optional teaching, not independent mastery or overall learning ability.
### RD06 — Reward Formula
Points = 10 + 2 × score for a completed session; range 10–20. Award once, no deductions. Child-facing completion emphasizes encouragement and points; detailed score retained for teacher report.
### RD07 — Audio
Local prerecorded instructions, vocabulary pronunciation and optional teaching/hint audio, gentle correct sound, supportive incorrect feedback and completion audio. Optional; initially off. No cloud TTS dependency. Visual learning remains fully functional without audio. CP03 AD01–AD06: master and BGM default off; independent BGM/voice/SFX gains default 20/60/30%; optional click, selection and 2–3 s celebration; BGM only Welcome, Student Selection and Activity Selection; teacher area silent. Replay obeys mute. Preferences local to browser/origin, not student. See audio-behaviour-specification.md v1.1 for normative playback policy.
### RD08 — Navigation
Home → profile selection → activity selection → asset preparation → optional Learn cards (back/next/skip) → Practise → completion/reward. Teacher Portal accessible from home via PIN; lock/logout returns to locked entry. Exit before start returns to selection; exit during either learning or practice requires confirmation; confirmed exit discards incomplete session; cancel resumes. Continue learning returns to activity selection; change student returns to profile selection. Only completed results persisted.
### RD09 — Reporting
Attempts = count of synchronized completed results for selected student. Average Score Percentage = arithmetic mean of individual attempt percentages (score/maxScore × 100). Total Points = sum of earned points. Empty report: attempts 0, points 0, average N/A. Show individual synchronized activity records and scores; metrics measure practice, not mastery. Charts optional, not a new requirement.
### RD10 — Synchronization
Save locally as PENDING before sending. Trigger synchronization at completion, reconnection and application startup; retry temporary failures with simple backoff (interval to be designed). Keep PENDING on network/server failure or timeout. Reuse unique attemptId on retries; SQLite unique constraint prevents duplicates. Identical existing record confirms success; same ID with different data rejected rather than overwritten. Mark SYNCED only after confirmed backend storage. IndexedDB write failure must expose save error, not claim success. Invalid data remains locally preserved with synchronization error exposed. Exact API, retry scheduling and error presentation deferred to detailed design.
### RD11 — Supported Environment
Tablet-first landscape, smartboard secondary, desktop/laptop development. Modern Chromium browsers, touch and mouse. Reference viewports: 1024×768, 1366×768, 1920×1080 CSS px. Document actual browser/device; label emulated tests accurately. No native app; responsive portrait browser support at 360/390/430 CSS px is required by DF07.
### RD12 — Quality Testing Protocol
Use QA01–QA05 criteria in section 4. Extensibility experiment on separate branch. Performance: 180 measurements as specified. Offline scenarios: disconnect mid-activity; complete offline; reconnect; multiple pending records; backend unavailable; lost response after successful storage; repeated synchronization; teacher report accuracy. Include LC-T01–LC-T10 from baseline-impact-review.md, including disconnect during Learn and Practice, card/hint accessibility and feedback paint. Include AU-T01–AU-T10; retain the 180-sample visual protocol and report separate audio latency. Preserve actual evidence and report failures honestly.

### RD13 — Teacher security (TD01/04/05)
Shared six ASCII digit PIN, salted scrypt hash configured server-side, opaque server-side session, 15-minute idle and 8-hour absolute lifetime, persistent throttle (5 failures/IP and 20 global per five minutes; reserve concurrent attempts before verification), same-origin HTTPS, CSRF protection. No offline teacher access. See system-design.md v1.3.
### RD14 — Student lifecycle and cache (TD03/06/07)
Name trimmed 1–40 Unicode characters, no control characters; existing avatar allowlist; archive/restore with version checks. Network-first active roster, atomic cache replacement, stale fallback only network/5xx. Refresh on reconnect and before online session; active session retains ID. No hard delete.

## 7. Initial traceability matrix
| Requirement | Module | Design mechanism | Test category | Demo scene | Slide |
|---|---|---|---|---|---|
| FR01 | Learning | StudentProfile | Functional | 2 | 3,7 |
| FR02 | Learning | Activity selection | Functional | 2 | 3,7 |
| FR03 | Learning | Activity abstraction, cards, structured selection | Functional; LC-T01–03 | 2 | 6,7 |
| FR04 | Learning | FeedbackProvider, hints, AudioController | Functional; LC-T04–07; AU-T01–06 | 2,3,5 | 7,8,10 |
| FR05 | Reward | RewardCalculator | Functional | 2 | 6 |
| FR06 | Progress | LocalStore, SyncManager | Functional | 6 | 11 |
| FR07 | Teacher Portal | Protected ReportGenerator | CP02-T02,T07,T10 | 7 | 6,12,13 |
| FR08 | Portal/Auth infrastructure | PIN, session, middleware | CP02-T01–05,T12 | 7 | 12 |
| FR09 | Teacher Portal | StudentService, versioned archive | CP02-T06–10 | 6,7 | 12 |
| QA05 | Auth infrastructure | Server authorization | CP02-T01–05,T12,T14 | 7 | 12 |
| QA01 | Learning | Accessible cards and hints | Accessibility; LC-T05; AU-T07–08 | 3 | 8 |
| QA02 | All modules | Abstraction and modularity | Extensibility | 4 | 9 |
| QA03 | Learning | Client-side evaluation and hint paint | Performance; LC-T07; AU-T09 | 5 | 10 |
| QA04 | Learning/Progress | Local assets, IndexedDB and sync | Resilience; LC-T06; AU-T10 | 6 | 11 |

Extend with actual design references, code paths, test IDs, results and evidence links during later phases.

## 8. Assumptions and change control
Preserve Assignment 1 module dependencies: Learning → Reward and Progress; Teacher Portal (Reporting) → Progress. Shared ActivityResult; LearningManager, StudentProfile, abstract Activity and three subclasses, FeedbackProvider, RewardCalculator, ProgressManager, LocalProgressRecord, ReportGenerator, LearningReport, LocalStore, SyncManager and ProgressApiClient remain design baseline. Exact data fields, schema, API, retry intervals and UI styling are detailed-design work. The approved numerical targets and RD choices are internal elaborations, not lecturer-mandated values. No real PPDK user validation or test results yet. Any baseline change must record reason, affected requirements/design/tests and approval. CP01 approved LD01–LD06 and 45 questions; learning-content-specification.md v1.0 governs content, baseline-impact-review.md records change rationale and LC tests. Learning cards/hints are unscored and never persisted (BR01–12 unchanged). Report 1 text checked; full visual UML audit remains pending.

CP02 TD01–TD08 supersede the no-authentication and fixed-roster assumptions. Original Report 1 remains immutable; lecturer acceptance pending. CP02-T01–T14 required; compare QA02 extension against v1.3. CP03 AD01–AD06 approved; audio specification v1.0 governs playback, not learning content. All AU tests pending.

## 9. Revision history
| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-02 | Draft scope, FR, QA, acceptance criteria, business rules and traceability |
| 1.0 | 2026-12-02 | Project requester adopted RD01–RD12; consolidated baseline |
| 1.1 | 2026-12-02 | Integrate approved CP01 and AC-FR07-07; retain architecture and QA targets |

| 1.2 | 2026-12-06 | Integrate TD01–TD08; preserve CP01 |
| 1.3 | 2026-12-06 | Integrate AD01–AD06; add ten audio criteria; preserve nine FR and five QA |

## 10. Final design freeze amendments (DF01–DF07)
The following normative additions supersede conflicting earlier interaction descriptions. DF05 aggregate exposure approved by requester for fictional profiles only. Existing 102 criteria retained.
- AC-FR03-09: Selected number cards ascend; each valid next-block tap increments once, counter/word/labels agree, apple example appears only at n, reset affects count only.
- AC-FR03-10: Review and resume preserve attempt ID, question/option order, index, selected answer, attempts, solved state, hint and score; no extra result.
- AC-FR03-11: Try Again after committed completion creates fresh UUID and selection; prior result immutable; refresh active roster online before start.
- AC-FR03-12: Logo Home confirms unfinished discard, cancel preserves state, saving blocks exit; failed save retains existing retry/warning rules.
- AC-FR04-14: Continuous BGM within allowlist; Pop only valid transitions between allowed routes, Wood Tap only valid count; feedback SFX before voice, cancellation prevents stale audio; no new completion narration.
- AC-FR05-06: DF05: roster, activity and completion show personal known cumulative coins derived from unique committed attempts; no duplicate pending/synced counting; stale/unknown total labelled; no ranking.
- AC-FR06-09: DF05: aggregate reconciliation survives lost acknowledgement, repeated sync, stale snapshots and multiple devices; protected reports remain synchronized-only.
- AC-FR08-08: Logo Home from teacher area uses existing lock/revoke protocol; no protected content on return/back.
- AC-QA01-10: Match v8.9 assets and layout; verify portrait 360/390/430 CSS px plus existing landscape, long names, large totals, dynamic roster, keyboard/focus/dialog, reduced motion and contrast; report table may scroll horizontally.
RD15: Review starts at first existing card and resets review card/count only; resume returns to exact practice state. Try Again starts Learn with fresh selection and ID; no partial persistence. Number count is unscored. RD16: Coin display is a projection, not spendable currency; see approved DF05 contract in system design. RD17: v8.9 visual freeze, portrait responsive support in browser (not native app), system-ui font. UX-F01–15 and DF tests supplement existing QA. Audio specification v1.1 governs DF01. Final handoff v2.0 supersedes prior visual guidance; approved Students default and security/save rules override demo behavior.
Traceability: DF01→FR04/QA03/04; DF02/03→FR03/QA01; DF04→FR03/05/06; DF05→FR05/06/QA04/05; DF06→FR03/08; DF07→QA01. All new tests pending.
Revision v1.4: final design integration, 9 additional ACs (111 total; two DF05 criteria approved in v1.5). No new FR or QA.


Revision v1.5: requester approved DF05 on 7 December 2026. All 111 ACs normative; no new FR/QA. Functional scope frozen; changes require explicit review. All tests pending.
