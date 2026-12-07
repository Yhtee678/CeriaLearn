# CeriaLearn — Audio Behaviour Specification
Version 1.1 | CP03 approved AD01–AD06 | 2026-12-06 | Integrated in baseline v1.4

## 1. Scope and rationale
Provide optional sensory control, not clinical or educational efficacy claims. Preserve CP01 teaching content, question bank, feedback, scoring and CP02 authentication and student lifecycle. Four functional modules unchanged. No server settings, student fields, API or SQLite/IndexedDB schema changes. Existing FR04 and QA01/03/04 are refined; no new FR or QA. Existing RD07 initially-off audio policy remains authoritative.

## 2. Approved decisions
AD01 Preserve all CP01 prerecorded instructions, pronunciation, hint and correct/retry/completion feedback assets; add optional soft click, selection confirmation and 2–3 second celebration jingle. No new required audio dependency.
AD02 Master Sound defaults OFF on fresh device; BGM separately defaults OFF even after master enabled. Three independent volume controls (BGM, Learning Voice, SFX), 0–100%; approved defaults 20/60/30 respectively. Master mute stops every channel immediately, preserves preferences and never bypassed by replay. BGM enable switch independent of volume; zero volume is silent. No sound preview while master off.
AD03 BGM allowlist: Welcome, Student Selection, Activity Selection only; no BGM in asset preparation, Guided Learning, Practice, Completion, PIN or any Teacher Portal screen. Stop on navigation, hidden tab or lock; resume eligible BGM only if enabled and browser permits; never resume stale voice/SFX. No autoplay workaround.
AD04 Manual Speaker Replay plays current context voice from beginning, replacing prior voice; obey master and voice volume. Preserve existing automatic teaching voice triggers when sound enabled; do not add automatic narration triggers. No queued stale audio.
AD05 Device-local preferences using versioned localStorage key cerialearn.audio.v1; no identity association. Validate fields, clamp finite numeric volumes, default invalid/missing fields, catch storage failures and use in-memory state. Shared browser/origin preferences, not per student or physical-device guarantee. Reset to defaults optional UI, no account feature.
AD06 Shared client AudioController under infrastructure/audio; FeedbackProvider delegates playback; settings UI and navigation use same controller. Local packaged audio only, no runtime TTS, streaming or new dependencies required. Audio failure never blocks visual feedback, navigation, scoring, local save or sync.

## 3. Playback matrix
| Context | BGM | Voice | SFX |
|---|---|---|---|
| Welcome / student / activity selection | Optional | Existing contextual voice only | Pop only valid transitions within allowed routes |
| Asset preparation | No | No | No |
| Guided Learning | No | Existing teaching voice and replay | Wood Tap only on valid number count |
| Practice | No | Existing instruction/hint/replay | Correct OR retry; no extra answer click |
| Completion after local commit | No | No new completion narration | Jingle once per completed attempt, not on rerender |
| Teacher PIN / Portal | No | No | No; teacher area silent |

All playback requires master enabled, nonzero channel gain, permitted context and browser permission. BGM loops softly; fades only within permitted contexts; mute/hidden/forbidden context stops immediately. One voice and one SFX maximum; voice takes priority: suppress incidental SFX during voice, sequence meaningful feedback without overlapping speech; discard pending sound on navigation/mute. DF01: celebration jingle only; no new completion narration. Skip jingle if context changes. Jingle never delays completion UI. No sound on invalid/disabled/repeated action. Settings changes apply immediately; unmute does not replay previous feedback. No loud alarms or abrupt peaks; audition assets on target devices, no claim of calibrated safe SPL. Use original/licensed assets and record provenance.

## 4. Engineering contract
```ts
interface AudioPreferences {
  soundEnabled: boolean;
  bgmEnabled: boolean;
  bgmVolume: number;
  voiceVolume: number;
  sfxVolume: number;
}
```
Use a single app-scoped controller with setPreferences, setContext, playVoice, replayVoice, playSfx, stopAll; route context and visibility events cancel obsolete playback. Keep existing FeedbackProvider public contract or adapt internally; no changes to Question, LearningSession, ActivityResult or LocalProgressRecord. Use HTMLAudioElement or Web Audio only as needed; no required library. Catch play() rejection and media errors; no blocking await in answer evaluation. Preload optional session audio opportunistically and retain successfully loaded bytes for offline use; missing audio falls back to visual content, no network dependency for loaded learning. Do not make optional audio an essential asset readiness gate. BGM may be unavailable offline without affecting learning. Audio preferences must not contain auth/session data. Existing QA03 180 visual measurements and <=100 ms target unchanged; test representative sound-on paths and report audio latency separately (media events are not acoustic onset proof).

## 5. UI handoff
Retain v8.9 visuals; existing Sound toggle remains immediate master control. Add compact Audio Settings popover/dialog accessible from child navigation and learning screens without obscuring task; no new main destination. Show BGM enable switch, three labelled sliders with percentage and keyboard support; master off clearly indicates all channels muted while allowing preference edits. Speaker Replay visibly disabled or explained when muted/voice zero/unavailable; never silently unmutes. No BGM preview on prohibited screens. Settings must not reset current learning state or trigger scoring. Maintain 48x48 primary targets, contrast, visible focus, accessible slider names/values and dialog focus restoration; tablet landscape supported. Teacher portal remains silent and unchanged. Show unobtrusive audio unavailable state only when relevant, not repeated modal errors.

## 6. Verification
See acceptance-criteria-amendment.md. No actual assets, implementation, clinical validation or device testing completed. Volume values, BGM allowlist, teacher silence and arbitration policy are approved design defaults, not validated sensory outcomes. Baseline v1.4 is effective; historical CP01 content unchanged.

## 7. DF01 normative override
Keep one looping BGM instance across allowed routes without restart; stop immediately on leaving allowlist, mute or hidden tab. Pop uses selection-confirmation.mp3 only when source and destination both allowed and action valid. Wood Tap uses button-click.mp3 only on accepted count increment. Correct/Retry SFX precedes corresponding voice; if SFX muted, missing or fails, voice proceeds if permitted; bounded playback timeout, cancellation generation guard; visual feedback never waits. Replay cancels pending feedback sequence. Replacement celebration-jingle.mp3 once after local commit, no new narration. Audition and licensing pending.
