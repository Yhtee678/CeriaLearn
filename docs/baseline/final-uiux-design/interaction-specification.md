# Interaction specification — v2.0
## Learning and rewards
Select active student then activity. Draw 2 T01, 2 T02, 1 T03; shuffle options once; derive unique teaching concepts from selected questions. Number concepts ascending, not necessarily all five. Previous/Next/Skip remain available. Number tap increments once, Wood Tap only, counter and word update, per-block label persists, apple example appears after final tap. Count again resets only count. Vocabulary spoken on card entry and replay, not on each count.

Practice: first-response score only; incorrect answer shows specific hint and permits retry; correct locks options. Manual Next/Finish. Back to Learn opens existing concepts from first card, resets only review count/card state; Resume Practice preserves question index, options, selection, attempts, solved and score. No new result. Try Again after completion creates fresh attempt and starts Learning. Previous result immutable. Reward = 10+2*score; no partial reward; commit once before celebration. Derive personal totals from unique committed records, not independent mutable wallet. Pending/synced reconciliation and public roster data contract require engineering review. Teacher reports synchronized-only. No ranking/shop.

## Navigation
Logo no-op on welcome; home from roster/activity/completion; unfinished learn/practice confirm discard or stay; saving blocks exit; teacher lock/revoke before home. Preserve existing Home controls. No Pop on entering/leaving game or within game.

## Audio
Master OFF and BGM OFF initially; BGM/voice/SFX gains 20/60/30; localStorage cerialearn.audio.v1, validate and fallback. Single app-scoped controller. BGM loops continuously only across welcome/roster/activity; stop elsewhere and on hidden/mute. Pop only valid navigation between allowed pages; Wood Tap for valid count. Correct/Retry SFX then corresponding voice; immediate visual feedback independent of audio. Replay replaces current voice, obeys mute/zero; no stale playback on route change. Celebration jingle once after successful commit; no extra completion narration introduced. Teacher silent. Local assets only, optional audio failure never blocks learning or save. No runtime TTS. Settings preserve state. Follow prior CP03 for remaining policy.

## Production boundaries
Reference is simulated, not implementation. Real persistence, stable attempt IDs, idempotent sync, save retry, teacher security and accessibility are engineering obligations. DF01–DF07 require engineering baseline integration.
