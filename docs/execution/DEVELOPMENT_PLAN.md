# Fast-track execution plan
Engineering v1.5 / UI v8.9 frozen. This plan supersedes execution sequencing and ownership suggestions only, not product contracts. Progress is milestone-based, with no estimated durations or calendar targets. Confirm official submission requirements and team availability separately.

| Milestone | Reference track | Parallel human work |
|---|---|---|
| Foundation | P0 scaffold/contracts | lecturer scope/AI policy, asset rights, team availability |
| Reference implementation | P1–P5 implementation, continuous tests | demo outline, slides skeleton |
| Reference verification | P6 hardening, independent review, release gate | prepare member handoff |
| Member handoff | member kits and integration support | genuine guided implementation, tests, demo rehearsal |
| Final delivery | final regression and release | recording, slides, Report 2 |

## Branches and integration
Create foundation from initial main; commit scaffold/shared contracts there. Create reference/integration from foundation. For each workstream branch from current reference/integration, implement/test, merge via reviewed merge commit, record base/head/merge SHA. Sequence W01 backend (P1), W02 teacher (P2), W03 learning (P3), W04 progress (P4), W05 UI/audio (P5). UI shell may start earlier; one agent may interleave tasks but avoid conflicting simultaneous edits. Cross-cutting integration fixes go on reference/integration with explicit ownership. Keep reference branch heads and immutable release tag v1.0.0-reference only after approval. Do not merge unverified code to main.

Team track: develop starts from foundation, not reference/integration if actual reconstruction is intended. Create feature/backend, feature/teacher-portal, feature/learning, feature/progress, feature/ui-audio from develop at the appropriate dependency checkpoint. Merge prerequisites before dependent branches; use actual reference diffs and tests as guides. Shared contracts and scaffold reused. No blind cherry-pick masquerading as independent contribution. If time short, explicitly adopt verified reference code and assign genuine testing, fixes, reviews and documentation instead, subject to lecturer policy. Final develop regression before main release. Never rewrite author history.

## Workstream kits (after actual code)
Generate one concise kit per W01–W05: base/head SHA and diff, file map, contracts, implementation steps, rationale, commands/tests, known issues, acceptance checklist. Include dependency checkpoint and expected results from actual runs. Avoid duplicating full baseline. Members explain and verify their own contributions. Record actual authorship and AI assistance in Report 2.

## Execution controls
No additional design documents unless necessary to resolve a blocker. Prioritize critical path P0→P1→P4→P5→P6; P2/P3 independent where contracts allow. Keep demo/slides/report skeleton parallel; only use real evidence later. If resources are constrained, reduce redundant reconstruction/documentation, not security/data integrity tests or required functionality. Release rights and lecturer confirmation remain gates.
