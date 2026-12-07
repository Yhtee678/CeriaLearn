# CeriaLearn — CP01 Baseline Impact Review
2026-12-02 | Approved change scope; detailed integration review

## 1. Sources inspected
- CKS221-CSE341-Assignment_Instructions-2026(4).pdf, pp. 1–2: visual/audio learning examples include basic literacy and numeracy; prototype based on Assignment 1 architecture; four quality attributes demonstrated through evidence. Performance example says visual and sound feedback <100 ms, whereas Report 1 targets visual feedback within 100 ms and internal baseline measures audio separately. Preserve existing visual target and report audio measurements honestly; confirm lecturer expectations if needed.
- CKS221 ASSIGNMENT(2).pdf, printed pp. 3–10: FR03 names three activities; FR04 immediate visual/optional audio; six use cases; Learning Management responsibilities and dependencies; client-side processing; shared result and local-first persistence. Review based on extracted report text, not a fresh visual audit of all UML signatures.
- requirements-baseline.md v1.0; system-design.md v0.2 (DD01–23 subsequently approved in conversation); delivery-plan.md. Prior approved FR07 history clarification not yet incorporated into source files.

## 2. Architecture compatibility
| View | Impact | Action |
|---|---|---|
| Use Case, p.4 | Complete Learning Activity gains optional teaching step; word/picture matching expands detailed semantics | Preserve actors and six use cases; describe refinement |
| Logical, pp.5–6 | LearningManager, Activity, FeedbackProvider internal responsibilities elaborated | Update detailed class diagram; preserve four modules and Learning→Reward, Learning→Progress, Reporting→Progress |
| Process, p.7 | Learning example and hint loop precede existing completion | Update detailed activity/answer sequences; completion/sync unchanged |
| Development, p.8 | Local content and reusable components within Learning | Add files inside existing packages, no new functional module |
| Physical, p.9 | No deployment change | Preserve browser/Express/SQLite/IndexedDB |
| Decisions, p.10 | Five original architectural decisions preserved | Record CP01 as architecture-preserving refinement, not proof of extensibility |

Report 1 remains historical baseline; do not edit submitted PDF. Word-to-picture and picture-to-word are genuine functional elaborations, not explicitly specified in Report 1. Official case study supports literacy/numeracy, but lecturer has not individually approved CP01.

## 3. Requirements change set (target v1.1)
Retain FR IDs and all existing ACs. Update scope/workflow to include optional Learn stage, structured practice and hints. FR03: provide three named activities with optional guided examples and approved content variants. FR04: immediate visual and optional audio feedback including question-specific supportive hints. Add:
- AC-FR03-06: Each activity has 15 valid predefined questions, five per approved type (45 total), three distinct options and one correct answer per question.
- AC-FR03-07: Each session selects five distinct questions in 2/2/1 type order, with stable options during retries.
- AC-FR03-08: Learning cards cover selected practice concepts, support back/next/skip, and do not alter score, reward or persistence.
- AC-FR04-06: Incorrect answers display question-specific guidance and permit retry; corrected answers do not increase first-attempt score.
- AC-FR04-07: Loaded learning cards, questions and hints remain visually usable without network or audio.
- AC-FR07-07: Teacher can view individual synchronized activity records and scores (previously approved, independent of CP01).
RD02: replace content definitions with LC01–04. RD03: 15 per activity, five per type, 2/2/1 selection, five scored questions. RD04: add hints and stable options. RD05–06: unchanged formula; clarify practice score interpretation. RD07: add local vocabulary pronunciation and optional teaching/hint audio. RD08: insert learning phase and apply exit confirmation to learning and practice. RD09: unchanged aggregation; clarify not mastery. RD10–12: preserve; extend QA test coverage. BR01–12 unchanged; add unscored learning/hint rules by reference to LC03/05/06. Update traceability FR03/04 and QA01/03/04.

## 4. Detailed design change set (target v1.1 after recording v1.0 approval)
Existing source v0.2 has pending approval wording; record prior DD01–23 approval before CP01 revision. Proposed implementation contract (not executed):
```ts
interface LearningCard {
  conceptId: string;
  label: string;
  imageSrc?: string;
  colour?: string;
  audioSrc?: string;
  exampleText?: string;
}
interface LearningHint {
  text: string;
  imageSrc?: string;
  colour?: string;
  audioSrc?: string;
}
// Extend existing Question, preserving all existing fields.
// contentVariant: string; conceptIds: readonly string[]; hint: LearningHint
// Extend LearningSession with phase: 'LEARN' | 'PRACTISE',
// learningCards: readonly LearningCard[], currentCardIndex: number.
```
Use a phase separate from existing SessionStatus (IN_PROGRESS, COMPLETING, COMPLETED, ABANDONED), avoiding persistence changes. Activity owns content definitions and selection policy; default production policy 2/2/1, configurable per activity so experimental Shape Recognition need not implement irrelevant variants. LearningManager orchestrates selection, preparation, card navigation, skip/start practice, and guards answer submission until PRACTISE. Keep stable snapshots and existing completion guards. FeedbackProvider receives question hint for incorrect answer and returns visual feedback immediately; optional audio separate. Reuse common evaluation by option ID. Preload and retain all selected card/question/option/hint visual assets; optional audio failure degrades gracefully. No network calls for evaluation. Update detailed class, answer sequence and session state diagrams; add Learning Card flow. Existing completion/sync/ER/package dependencies unchanged. Add Learning data and reusable card/hint components within existing packages. No schema/API/ActivityResult changes. Exact method signatures and diagrams still need integration into system-design.md; this review is not code.

## 5. Verification additions
| Test | Expected |
|---|---|
| LC-T01 content integrity | 45 unique IDs; 15/activity; 5/type; three distinct options; exactly one correct; valid assets and hints |
| LC-T02 selection | 2/2/1 order, five distinct questions, stable option order on retry |
| LC-T03 guided cards | cover selected concepts; back/next/skip; no score or persistence side effects |
| LC-T04 scoring | wrong then correct earns zero for that question; five solved required; unchanged reward |
| LC-T05 accessibility | card/hint controls meet existing target/contrast/layout criteria; no forced audio; teacher assistance limitation recorded |
| LC-T06 offline | disconnect after preparation during Learn and Practice; cards/hints render; complete and save PENDING; reconnect and sync once |
| LC-T07 performance | retain 180 samples, 30/activity/condition; proposed balanced coverage 5 correct + 5 incorrect per type per condition; measure visible feedback including hint paint, report audio separately |
| LC-T08 extensibility | experimental Shape Recognition integrates without changes to Reward/Progress/Reporting; regression suite passes |
| LC-T09 exit and errors | exit confirmation, resume/discard, missing essential assets block entry, optional audio failure permits visual use |
| LC-T10 report | synchronized history and original metrics accurate; no learning-card or hint records |
All tests pending. No measured learning outcomes. Actual user testing, if possible and authorized, is separate from technical verification.

## 6. Delivery impact
Delivery plan D01: include 45-question bank and local teaching assets. D02: add learning-content-specification.md and this review. D03: include LC tests and traceability. D04 scene 2: show Learn, skip, practice variants, hint, reward; scene 3 accessibility; scene 5 feedback timing; scene 6 offline teaching and practice. Existing 9:30 storyboard is provisional; rehearse and adjust timing, do not sacrifice quality evidence. D05 slides 3/6/7/8: learning objectives, shared mechanics, HCI rationale and accessibility; slide 9 actual extension evidence; slide 13 limitations. D06 report remains two pages including title, official submission details prioritized. No additional official deliverable.

## 7. Decisions, risks and next steps
Approved CP01 and 45 questions; balanced 5/5/5 bank, exact matrix, concept metadata and test stratification are implementation defaults proposed by assistant. Picture-to-word may require teacher support; English instructions and colour discrimination are limitations. Additional content authoring, assets, review and testing effort is not measured. No Figma authorization inferred. Original baseline files are deliberately not overwritten in this turn: this review is the controlled change set for the next integration revision. Before coding, merge into requirements v1.1 and system design v1.1, update delivery plan, validate diagrams/contracts, and send incremental UI/UX handoff. Team-wide approval and lecturer-specific clarification remain pending.
