# CeriaLearn — Learning Content & Activity Mechanics Specification
Version 1.0 | CP01 | 2026-12-02 | Group 28

## 1. Approval and authority
The project requester approved LD01–LD06 and a 45-question bank. This specification records that approval and operationalizes the preceding LC01–LC08 proposal. The submitted Assignment 1 report remains immutable. Team review, lecturer confirmation of any disputed scope, educational validation and implementation tests remain pending. Exact question wording, asset artwork and the 5/5/5 distribution below are implementation defaults, not separately approved curriculum decisions.

| ID | Approved decision |
|---|---|
| LD01 | Foundational learning: basic concepts, early mathematics, early English |
| LD02 | Guided learning cards, one concept at a time, back/next/skip, unscored |
| LD03 | Nine question types, three per existing activity |
| LD04 | Question-specific supportive guidance after incorrect answers |
| LD05 | Structured selection of five distinct questions covering all three types |
| LD06 | Preserve scoring, reward, architecture, API and database |

## 2. LC01–LC02: Objectives and content
| Activity | Domain | Content | Intended practice outcome |
|---|---|---|---|
| Colour Recognition | Basic concepts and vocabulary | Red, Blue, Yellow, Green, Orange | Associate names with colours and recognize colour across objects/shapes |
| Number Recognition | Early mathematics | 1–5; One–Five; groups of 1–5 familiar objects | Recognize symbols, count and associate number with quantity in both directions |
| Picture Matching | Early English and visual recognition | Cat, Dog, Bird; Apple, Banana, Orange; Ball, Car, Book | Match identical pictures and associate familiar objects with written English words |

English is the proposed content language; optional local pronunciation audio supports exposure, not speech assessment. These are foundational practice goals, not a validated curriculum or proof of mastery. Orange (colour) and Orange (fruit) use separate concept IDs. No arithmetic, spelling, speech recognition, adaptive difficulty or new production activity.

## 3. LC03: Guided learning
After activity selection, select the five practice questions and prepare all required local assets before displaying learning cards. Derive a deduplicated card sequence covering target concepts and any vocabulary required to understand the selected options. Cards present one concept at a time: colour swatch/name/example; numeral/number word/countable objects; picture/word. Use consistent artwork between cards, questions and hints. Back and Next navigate manually; last card offers Start Practice; Skip to Practice is available throughout. No timer, autoplay or mandatory audio. Audio initially off; enabled audio may be replayed explicitly. Cards do not count toward five questions, score, rewards or persisted results. No learning-card history. Exit confirmation applies once learning begins; cancelling resumes current card; confirmed exit discards incomplete session. Asset failure prevents entry if essential visuals unavailable; optional audio failure does not block learning. Offline guarantee begins after asset preparation, not cold reload.

## 4. LC04: Question bank and content contracts
Exactly 15 predefined questions per activity, 45 total. Each question has exactly three distinct selectable options and one unambiguous correct answer. Default allocation: five questions per type. This balanced allocation is an engineering choice under the approved total; review content with team. Stable question IDs CR/NR/PM-T01–03-01–05. All assets bundled locally. No external runtime content service.

| Type | Definition | Count |
|---|---|---:|
| CR-T01 | Colour name to swatch | 5 |
| CR-T02 | Colour name to familiar object | 5 |
| CR-T03 | Match colour across different shapes | 5 |
| NR-T01 | Number name to numeral | 5 |
| NR-T02 | Count pictured objects and select numeral | 5 |
| NR-T03 | Given numeral, select group of objects | 5 |
| PM-T01 | Identical picture matching | 5 |
| PM-T02 | Written word to picture | 5 |
| PM-T03 | Picture to written word | 5 |

### 4.1 Content authoring matrix (45 question definitions)
Each row below defines five questions in order. Correct answers are identified by semantic value, not position. Distractors are ordered examples; shuffle option order once at session preparation, never during retry. This matrix is a content specification, not executable seed data or completed artwork.

| Type | Five targets (01–05) | Distractors for each target, in corresponding order |
|---|---|---|
| CR-T01 | Red; Blue; Yellow; Green; Orange | Blue/Yellow; Red/Green; Blue/Orange; Yellow/Red; Green/Blue |
| CR-T02 | red block; blue car; yellow banana; green ball; orange cup | blue block/yellow block; red car/green car; red apple/blue cup; yellow ball/blue ball; red cup/green cup |
| CR-T03 | red cube; blue cube; yellow cube; green cube; orange cube | blue/yellow circles; red/green circles; blue/orange circles; red/yellow circles; blue/green circles |
| NR-T01 | One; Two; Three; Four; Five | 2/3; 1/4; 2/5; 3/5; 1/4 |
| NR-T02 | 1 apple; 2 blocks; 3 balls; 4 apples; 5 blocks | 2/3; 1/3; 2/4; 3/5; 3/4 |
| NR-T03 | 1; 2; 3; 4; 5 | 2/3 blocks; 1/3 blocks; 2/4 blocks; 3/5 blocks; 3/4 blocks |
| PM-T01 | Cat; Dog; Apple; Ball; Book | Dog/Bird; Cat/Bird; Banana/Orange; Car/Book; Ball/Car |
| PM-T02 | Bird; Banana; Orange; Car; Cat | Cat/Dog; Apple/Orange; Apple/Banana; Ball/Book; Dog/Bird |
| PM-T03 | Dog; Apple; Ball; Book; Banana | Cat/Bird; Banana/Orange; Car/Book; Ball/Car; Apple/Orange |

Templates: CR-T01 Find the [colour] colour; CR-T02 Which object is [colour]?; CR-T03 Find the same colour; NR-T01 Find the number [word]; NR-T02 How many [objects]? (use singular/plural appropriate to prompt, or neutral “How many?”); NR-T03 Find [numeral] blocks; PM-T01 Find the same picture; PM-T02 Find the [word]; PM-T03 What is this? For PM-T01 correct option uses identical asset. For CR-T02 same-object distractors where feasible reduce object-identity shortcuts; varied-object example is intentional but not evidence of generalization. For NR quantity groups use clearly separated equally sized objects, no decorative countable distractors. All nine vocabulary words appear as targets across PM types; not every word appears in every type. Avoid ambiguous shades and misleading images. Review each question and hint against its intended objective.

## 5. LC05: Feedback
First correct answer: immediate positive visual feedback and optional gentle audio; score increments once. First incorrect answer: immediate supportive feedback plus question-specific hint; no penalty or automatic advancement. Subsequent incorrect answers repeat/retain hint. Correct after hint permits Next but earns no first-attempt score. Colour hint shows named target swatch; number hint demonstrates count or numeral–quantity pair; picture hint shows target picture and word. For identical matching, show target again; for picture-to-word, show picture and written word. Hints may reveal answer deliberately; practice is instructional, not independent assessment. Keep options stable; do not highlight only by colour. Audio failure never blocks visual feedback. No hint levels or adaptive logic.

## 6. LC06: Session, scoring and reward
Select two distinct T01, two distinct T02 and one T03 question from each activity's bank, in that order. Random selection within each type; shuffle options once. Five scored questions, three options each, retry until correct, manual Next. First-attempt score 0–5, maxScore 5, percentage score/5 × 100; reward 10 + 2 × score (10–20) only after all five solved. Preserve existing immutable ActivityResult and local-commit-before-success rule. No records for skipped cards or abandoned sessions. Teacher reports retain Attempts, Average Score Percentage, Total Points and synchronized history; score represents first responses after optional teaching, not independent mastery. No per-question or hint telemetry. Existing scores may not be directly comparable across content versions; prototype uses fictional data and no migration is required unless actual earlier records exist.

## 7. LC07: Accessibility and limitations
Retain 48 × 48 CSS px primary targets, normal text contrast 4.5:1, large text 3:1, non-colour-only feedback, optional audio, touch and mouse, landscape viewports 1024×768, 1366×768, 1920×1080. Calm Blocky Playground visuals; no forced sound, timer, flashing or complex gestures. Picture-to-word requires emerging literacy; one such question per session may require teacher support. Optional audio and visual hints reduce but do not remove this barrier. Do not claim universal accessibility; colour discrimination remains intrinsic to Colour Recognition. No real PPDK testing or educational efficacy evidence yet.

## 8. LC08: Engineering boundaries and acceptance
See companion baseline-impact-review.md for exact affected sections and proposed contract updates. Preserve FR01–FR07 IDs, four modules, three dependencies, seven-field ActivityResult, SQLite, IndexedDB, REST endpoints, reward and sync. Learning-only changes include content metadata, learning phase, asset preparation, structured selection and hint presentation. QA targets unchanged; test added states and content variants. No Figma changes performed.

## 9. Handoff and completion gate
UI/UX workspace may resume high-fidelity design using approved visual direction and this specification, subject to explicit Figma authorization. Add learning-card states, question variants, hint states, offline and asset errors without adding main navigation destinations. Implementation gate: validate all 45 question definitions, produce consistent local assets/audio, finalize Learning-only contracts, update requirements/design/delivery documents and obtain team review. No implementation or test results are asserted.
