# CeriaLearn — Delivery Plan
Version 1.5 FROZEN | CP01, CP02 and CP03 integrated | 7 December 2026 | Group 28

## 1. Delivery baseline
Assignment 2: Quality-Driven Software Prototype. Preserve the submitted Assignment 1 architecture. Submission deadline: Week 13. The official requirements are a working prototype, evidence of at least four quality attributes, source code, demonstration link/video and a 1–2 page submission document. Presentation is planned separately; its official format remains unconfirmed.

## 2. Deliverables
| ID | Deliverable | Output |
|---|---|---|
| D01 | Working Prototype | Source code, GitHub repository, README, reproducible setup |
| D02 | Design & Engineering Documentation | Lightweight design documents, diagrams, decisions and contribution records |
| D03 | Testing & Quality Evidence | Test cases, actual results, raw evidence and traceability |
| D04 | System Demonstration | Storyboard, narration, video and accessible link |
| D05 | Presentation | Slides, speaking script, Q&A preparation and rehearsal |
| D06 | Report 2 | Maximum two pages including title; no separate cover or contents |

## 3. D01 — Working Prototype
Implement FR01–FR09 and QA01–QA05 in requirements-baseline.md v1.3, including 45 questions, guided learning cards, hints and bundled teaching assets defined in learning-content-specification.md. Use React/TypeScript, IndexedDB, Express/Node.js and SQLite with HTTP REST/JSON.

```text
frontend/src/modules/learning/{activities,components,services,data,types,hooks}/
frontend/src/modules/rewards/
frontend/src/modules/progress/
frontend/src/modules/teacher-portal/{reporting,student-management,components}/
frontend/src/infrastructure/{local-storage,synchronization,api,auth,audio}/
frontend/src/shared/types/
backend/src/{routes,services,repositories,database,middleware}/
tests/
docs/
README.md
.gitignore
```
README template: Project Overview; Features; Architecture and Technology Stack; Project Structure; Installation and Configuration; Running the Application and Database Initialization; Running Tests; Quality Attributes and Evidence Links; Documentation; Team Contributions.

## 4. D02 — Design & Engineering Documentation
| Document | Content |
|---|---|
| requirements-baseline.md | Scope, FR, QA, acceptance criteria, business rules, decisions, traceability |
| learning-content-specification.md | Approved CP01 learning mechanics and 45 question definitions |
| baseline-impact-review.md | CP01 change rationale and LC-T01–LC-T10 |
| assignment-1-final.pdf | Submitted architecture baseline and 4+1 views |
| system-design.md | Architecture mapping, module responsibilities, classes, interfaces, dependencies, infrastructure, runtime behaviour, design principles and trade-offs |
| Database design | SQLite schema, constraints, IndexedDB structure |
| API design | Endpoints, requests, responses, validation and errors |
| ui-ux-design.md | User flows, wireframes, design system, final UI, accessibility and HCI rationale |
| Design decisions | Context, alternatives, decision, rationale, consequences, related requirements |
| development-plan.md | Tasks, owners, milestones, Git workflow and contribution records |

Database and API design may be embedded in system-design.md or linked rather than duplicated. Maintain design-to-code consistency. Record actual changes and reasons; do not silently change the architecture.

## 5. D03 — Testing & Quality Evidence
Test categories: functional, accessibility, extensibility, performance, offline resilience, data integrity, integration and reproducibility.

Test case template: ID; related requirement; objective; preconditions; environment; steps; expected result; actual result; status (Not Tested/Pass/Fail); evidence reference.

Quality evidence template: quality objective; architectural decision; implementation; testing method; acceptance criteria; actual results; raw evidence; conclusion and limitations.

| QA | Evidence |
|---|---|
| QA01 | UI screenshots, touch target/contrast measurements, interaction checklist |
| QA02 | Extension branch, code diff, class design, regression results |
| QA03 | Raw latency measurements, traces, network evidence, environment |
| QA04 | IndexedDB records, network logs, SQLite records, retry and duplicate prevention tests |

Include LC-T01–LC-T10 from baseline-impact-review.md; all pending. Collect evidence throughout development. Never fabricate results. Distinguish simulated devices from physical-device tests and do not claim validated suitability for all special needs children without user research.

## 6. D04 — System Demonstration
| Scene | Content and evidence |
|---|---|
| 1 | System introduction and target users |
| 2 | Select student, show all three learning objectives, demonstrate Learn cards and skip, complete one structured practice with guided hint, points and recording |
| 3 | Accessibility: large controls, uncluttered cards/hints, visual/audio feedback, independent audio controls, silent learning, tablet layout |
| 4 | Extensibility: Activity abstraction, ActivityResult, experimental Shape Recognition, Git diff and regression tests |
| 5 | Performance: local evaluation, actual latency results including hint paint, separate audio measurement and network evidence |
| 6 | Disconnect after preparation, continue loaded Learn and Practice, PENDING, reconnect, SYNCED, SQLite and duplicate prevention; demonstrate exclusion of pending records using an online reporting client |
| 7 | Teacher API denial, PIN login, create/edit/archive/restore, archived late sync and report metrics/history, logout and revoked session denial |
| 8 | Verified outcomes and limitations |

Script template: Scene | Screen/action | Narration | Evidence. Record actual behaviour and measured results. Rehearse the storyboard without sacrificing QA evidence.

## 7. D05 — Presentation
Proposed 15 slides; adjust when presentation instructions are available.
1. CeriaLearn — title, course, group.
2. Problem Context & Objectives.
3. System Scope & Requirements — three foundational learning objectives.
4. System Architecture — modular client-server and rationale.
5. Architecture to Implementation — 4+1 mapping and actual package structure.
6. Detailed Software Design — classes, responsibilities, Activity, shared Learn/Practise mechanics, ActivityResult and principles.
7. Human-Centred Interface Design — flows, guided cards/hints, final UI and HCI rationale.
8. QA01 — Usability / Accessibility.
9. QA02 — Modularity / Extensibility.
10. QA03 — Performance.
11. QA04 — Offline Resilience.
12. QA05 — Security and CP02 change rationale.
13. System Verification & Testing.
14. Architectural Trade-offs & Limitations — reading demands, practice score not mastery, no educational efficacy claims.
15. Conclusion & Team Contributions.

QA slide template: quality objective and acceptance criteria; design mechanism; implementation; verification method; target vs actual result; evidence-backed conclusion. Prepare speaking notes, Q&A and rehearsal. Demonstration proves behaviour; presentation explains design and evidence.

## 8. D06 — Report 2
Team planning constraint: maximum two pages total, including title. No separate cover or table of contents.

Page 1: compact institutional/course/project title; 1.0 Group Information; 2.0 System Overview (optional); 3.0 Group Member Contributions (Member and Matric No. | Assignment 1 | Assignment 2).

Page 2: 4.0 GitHub Repository and Access Information (URL, confirmed access method, README); 5.0 System Demonstration (link); 6.0 Supporting Documentation and Evidence (optional links).

Prioritize mandatory group details, contributions to both assignments, repository access and demonstration link. Confirm safe credential submission with lecturer. Never publish personal passwords or secrets. Keep personal information and credentials in appropriate private channels.

## 9. Roadmap and records
| Phase | Record |
|---|---|
| 0 Architecture review | assignment-1-final.pdf |
| 1 Delivery planning | delivery-plan.md |
| 2 Requirements | requirements-baseline.md |
| 3 Detailed design | system-design.md |
| 4 UI/UX | ui-ux-design.md, design files, learning-content-specification.md, baseline-impact-review.md |
| 5 Development planning | development-plan.md |
| 6 Implementation | Source code and Git history |
| 7 Verification | test-plan.md and test-results.md |
| 8 Integration | README, setup and reproducibility |
| 9 Demonstration | Script and video |
| 10 Presentation | Slides, notes and rehearsal |
| 11 Report 2 | Two-page PDF |
| 12 Final submission | Quality gate and link verification |

Suggested docs folders: 01-requirements, 02-architecture, 03-detailed-design, 04-ui-ux, 05-design-decisions, 06-testing, 07-quality-evidence, 08-team-contributions, 09-delivery. Avoid duplicate documents. Assign owners, contributors, outputs, acceptance criteria and evidence to each task.

## 10. Final quality gate
- [ ] All nine FR and five QA verified with actual evidence; LC-T01–LC-T10 and CP02-T01–T14 and AU-T01–AU-T10 executed and recorded.
- [ ] Architecture, detailed design and code consistent.
- [ ] Another member can reproduce setup using README.
- [ ] Demonstration and presentation claims supported by evidence.
- [ ] Contributions accurate; links accessible; report within two pages.
- [ ] No secrets or real student data in repository.
- [ ] Presentation rehearsal completed.

## 11. Open delivery decisions
Detailed rubric, presentation format/duration, video duration, repository access method and public deployment remain unconfirmed. Slide count and documentation structure are internal proposals, not official mandates.

## 12. CP02 delivery integration
Add CP02-change-proposal.md and ui-ux-handoff.md to D02. D03 includes CP02-T01–T14, all Not Tested; QA05 evidence redacted API denial, valid session, expiry/revocation, throttle, CSRF, cookie flags, no mutation. Scene 6 includes archive on online teacher device while child offline; scene 7 summarizes late sync, restore and logout. Preserve all original QA evidence. no secrets in recording. Slide 12 security; slide 13 verification; slide 14 limitations (shared PIN, public progress, stale offline roster). Update traceability accordingly. Phase 5: confirm lecturer/team scope; assign migration/security, student API, cache integration, portal UI and verification owners; dependency order schema → auth middleware → protected CRUD/report → roster cache → UI → integration and regression. Report 2 remains two pages. No implementation started.

## 13. CP03 delivery integration
D01 includes approved audio controls and local assets; D02 includes audio-behaviour-specification.md v1.1 and acceptance-criteria-amendment.md; D03 includes AU-T01–AU-T10 and actual audio asset provenance, settings persistence, playback policy, failure and regression evidence. All Not Tested. D04 scene 3: show independent controls, voice-only mode, master mute and no BGM during learning; scene 5 retain 180 visual samples and separate audio latency; scene 6 show offline visual fallback. D05 slide 8 explains sensory choice without clinical claims. No new official deliverable, slide or fixed duration; edit narration to preserve required evidence. Phase 5 assign audio asset/controller/UI/test owners; controller and policy before UI wiring, then integration and regression. Report 2 unchanged.

## 14. Revision history
- v1.0: original delivery plan.
- v1.1: integrate CP01 learning content, evidence and demonstration/presentation changes; report constraints unchanged.

- v1.2: CP02 approved scope, QA05 and delivery integration.
- v1.3: CP03 audio controls, evidence and delivery integration.

## 15. Final design delivery integration
D01 implement v8.9 reference, not demo JS; D02 preserve final handoff v2.0 and impact review; D03 add UX-F01–15 and DF verification, asset audit, visual screenshots, responsive tests. D04 show number counting, review/resume, Try Again and cumulative coins within learning scene; retain all five QA evidence segments. D05 explain final design and trade-offs, no extra slide required. D06 unchanged two pages. See implementation-plan.md for dependency gates, owners and evidence. All formal tests pending. DF05 public aggregate approved for fictional profiles; asset licensing and lecturer CP02 confirmation remain release gates. Revision v1.4: final design integration.
