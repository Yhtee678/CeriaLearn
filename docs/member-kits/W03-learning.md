# W03 Learning and rewards

Base `c9b1bea`, head `1ad3c47`, integration `d478b96`. Run `git diff c9b1bea..1ad3c47`. Use the unmodified question bank and shared result contract on foundation.

- `client/learning/content.ts` adapts the 45 questions, gives options stable IDs, selects 2/2/1 and resolves guided cards.
- `client/learning/session.ts` owns immutable snapshots, count, review/resume, first-response scoring and completion. It calls the injected recorder before finishing and retries the exact same frozen result.
- Run `npm test -- -t "approved bank|retry and review"`. Expected results from the executed suite are 45 questions, exactly one answer per item, no duplicate question IDs, retained review state, score 4 and points 18 for the test path, and a different UUID on Try Again.

Use W05 to reproduce the child journey in a browser. Verify spoken vocabulary, visual semantics and the extension gate separately.

Integration commit `7cda4cf` extracted the same reward calculation into `client/reward.ts` and injected it into the learning manager. Use that module boundary when adopting the final integrated code.

The v8.9 restoration supplies the approved colour examples as card presentation data and includes those image paths in the existing lesson asset preparation. The count, review and scored question transitions remain in LearningManager. The browser fidelity checks exercise all nine question layouts and the completed counting example.

## Release-readiness handoff

Open `client/learning/LearningScreen.tsx` and trace the three-entry registry through LearningManager into `client/reward.ts`. Demonstrate a retry hint, Back to Learn, Resume Practice, and Try Again. The suite checks all 45 bank entries, the 2/2/1 sampling contract, a second completed attempt with a distinct ID, and preservation of the original result when a lock timeout requires Retry Save. Shape remains experiment-only, and historical activity IDs render as labels in reports.
