# CeriaLearn — Detailed System Design
Version 1.5 FROZEN | CP01, CP02 and CP03 approved scope integrated | 7 December 2026 | Group 28

## 1. Purpose and baseline
Inputs: final Report 1 (`CKS221 ASSIGNMENT(2).pdf`), requirements-baseline.md v1.5, delivery-plan.md v1.5, learning-content-specification.md v1.0 and baseline-impact-review.md. This document elaborates implementation design; it does not replace the 4+1 architecture. No implementation or test results are claimed. Report 1 sections 1–7 were cross-checked in text; original diagram graphics have not been fully audited in this review.

## 2. Architecture and boundaries
React/TypeScript browser client; Node.js/Express REST/JSON server; IndexedDB local persistence; SQLite centralized records. Four functional modules only. Learning depends on Reward and Progress; Reporting depends on Progress's synchronized records through the shared API client. Shared Types and Supporting Infrastructure are not functional modules. Teacher PIN authentication only; no real student data, full offline reload, or incomplete-session restoration.

| Module | Responsibility | Main components |
|---|---|---|
| Learning Management | Profile selection, activity selection, guided learning cards, structured selection, local evaluation, session coordination, guided feedback | LearningManager, StudentProfile, Activity, three subclasses, ActivityRegistry, FeedbackProvider |
| Reward Management | Completion reward calculation | RewardCalculator |
| Progress Management | Durable local result and sync coordination | ProgressManager, LocalProgressRecord |
| Teacher Portal Management | Protected reporting and student management | ReportGenerator, LearningReport, StudentManagementController |
| Supporting Infrastructure | Storage, transport, retry, roster and authentication | LocalStore, SyncManager, ProgressApiClient, StudentApiClient, TeacherAuthService |

## 3. Contracts and detailed class design
```ts
interface StudentProfile { studentId: string; displayName: string; avatar: string }
interface AnswerOption { optionId: string; label?: string; imageSrc?: string; colour?: string; accessibleLabel: string }
interface LearningCard { conceptId: string; label: string; imageSrc?: string; colour?: string; audioSrc?: string; exampleText?: string }
interface LearningHint { text: string; imageSrc?: string; colour?: string; audioSrc?: string }
type LearningPhase = 'LEARN' | 'PRACTISE';
interface Question { contentVariant: string; conceptIds: readonly string[]; hint: LearningHint; questionId: string; instruction: string; instructionAudioSrc?: string; promptImageSrc?: string; promptLabel?: string; options: AnswerOption[]; correctOptionId: string }
type SessionStatus = 'IN_PROGRESS' | 'COMPLETING' | 'COMPLETED' | 'ABANDONED';
interface LearningSession { phase: LearningPhase; learningCards: readonly LearningCard[]; currentCardIndex: number; attemptId: string; studentId: string; activityId: string; questions: Question[]; currentQuestionIndex: number; score: number; attemptsOnCurrentQuestion: number; currentQuestionCorrect: boolean; status: SessionStatus }
interface ActivityResult { attemptId: string; studentId: string; activityId: string; score: number; maxScore: number; pointsEarned: number; completionTime: string }
type SyncStatus = 'PENDING' | 'SYNCED';
interface LocalProgressRecord { result: ActivityResult; syncStatus: SyncStatus; retryCount: number; lastSyncError?: string; nextRetryAt?: number; retryBlocked?: boolean }
interface LearningReport { studentId: string; attempts: number; averageScorePercentage: number | null; totalPoints: number }
interface IRewardCalculator { calculatePoints(score: number, maxScore: number): number }
interface IProgressRecorder { recordResult(result: ActivityResult): Promise<void> }
interface ILocalStore { saveRecord(record: LocalProgressRecord): Promise<void>; getPendingRecords(): Promise<LocalProgressRecord[]>; markSynced(attemptId: string): Promise<void>; updateRetryMetadata(attemptId: string, metadata: {retryCount: number; lastSyncError?: string; nextRetryAt?: number; retryBlocked?: boolean}): Promise<void> }
interface ISyncManager { start(): void; syncPending(): Promise<void>; stop(): void }
interface IProgressApiClient { submitResult(result: ActivityResult): Promise<{attemptId: string; status: 'SYNCED'}>; getStudentResults(studentId: string): Promise<ActivityResult[]> }
```
Contracts are integrated design TypeScript signatures, not tested source code. `retryBlocked` explicitly distinguishes permanent errors from eligible pending records without adding a sync state. Use immutable snapshots and immutable completed result payloads.

Activity is abstract with activityId, title, readonly questionBank, getQuestions(count) and evaluateAnswer(question, optionId). Common evaluation compares option IDs; subclasses supply their own identity and question bank. Production activities each supply 15 questions, five per type, a concept-card catalogue and selection policy. getQuestions(count) selects 2/2/1 distinct questions for count=5; shuffle options once. Expose getLearningCards(questions): LearningCard[] to resolve deduplicated concept IDs including required option vocabulary. Selection policy is activity-specific so experimental extensions need not implement irrelevant variants. Quantity and count hints use locally authored images; prompt numerals/words may use instruction or the optional promptLabel field. Validate content references before entry. ActivityRegistry lists and retrieves registered activities; no unrelated module hard-codes activity types. Shape Recognition is an experimental branch only.

LearningManager methods: selectStudent, startActivity (async asset preparation), previousLearningCard, nextLearningCard, startPractice (also handles skip), submitAnswer, nextQuestion, completeActivity (async local commit), exitActivity, subscribe, getSnapshot. Constructor receives reward and progress interfaces, FeedbackProvider and ActivityRegistry. React uses a useLearningSession hook with useSyncExternalStore; stable cached immutable snapshots change only when state changes. Create manager once per application instance, clean up subscriptions. React renders state, not a second copy of business rules.

FeedbackProvider: getFeedback(isCorrect, hint?: LearningHint), playFeedback(isCorrect, hint?: LearningHint), playInstruction(audioSrc), setAudioEnabled(enabled). Audio initially off, local assets, playback errors never block visual feedback. FeedbackProvider delegates playback and setAudioEnabled to the shared AudioController; no separate mute state. See section 13. RewardCalculator validates integer score/maxScore and returns 10 + 2*score. ProgressManager saves PENDING locally and triggers sync asynchronously after commit; its promise resolves after local commit, not network success. LocalStore hides IndexedDB transactions. SyncManager handles eligibility, retries and confirmation. ProgressApiClient hides HTTP. ReportGenerator retrieves synchronized records once and derives LearningReport; UI uses the same records for history. No local pending records in teacher view.

## 4. Runtime rules
- Dynamic fictional active roster; five initial seeds. Refresh before online start; stale cache allowed only on network/5xx failure. Select one before starting. Lock student/activity identity for session. Generate UUID attemptId at start (secure context required for crypto.randomUUID or use a suitable UUID library).
- Select five questions and derive learning cards before starting; preload all essential card/question/option/hint visuals. Block entry with retry/exit on essential asset failure. Enter IN_PROGRESS with phase LEARN, navigate cards manually, startPractice switches once to PRACTISE; skip has same transition. No scoring or persistence during Learn. Retain loaded assets (e.g. decoded images or in-memory blob URLs) throughout session; optional audio failure permits visual learning. No reliance on a future network fetch for loaded questions.
- Accept valid answer only while IN_PROGRESS, phase PRACTISE and question unsolved. Increment attempts for accepted answers; increment score only if first accepted answer is correct. Retry until correct, no timer or penalty; display question-specific hint after incorrect answer, retain option order. Publish visual feedback before optional audio; do not await playback. Manual Next only after correct; final Next/Finish initiates completion. Ignore duplicate events after question solved or completion begins.
- On completion freeze one ActivityResult including timestamp, compute points once, enter COMPLETING. Commit local PENDING record before displaying successful completion. Reuse exact result on retry; local save must not reset an already SYNCED record. If save fails retain result in memory and offer retry; closing browser before successful commit may lose it.
- Successful local commit transitions session to COMPLETED regardless of network. Confirmed exit from IN_PROGRESS (either phase) discards incomplete session; no partial records or rewards. During COMPLETING prevent accidental exit while saving; if save failed, explicit warning before leaving unsaved result.
- Reporting: attempts=count, average=mean(score/maxScore*100), points=sum. Empty: 0, null (N/A), 0. History shows synchronized activity, score, points and completion time. Unknown activity IDs may display their identifier rather than breaking reports.

## 5. Storage design
SQLite: enable foreign keys per connection. Seed five fictional students once; never overwrite existing IDs. Suggested schema:
```sql
CREATE TABLE students (
 student_id TEXT PRIMARY KEY NOT NULL,
 display_name TEXT NOT NULL,
 avatar TEXT NOT NULL,
 archived_at TEXT,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 1 CHECK(version >= 1)
);
CREATE TABLE activity_results (
 attempt_id TEXT PRIMARY KEY NOT NULL,
 student_id TEXT NOT NULL REFERENCES students(student_id),
 activity_id TEXT NOT NULL,
 score INTEGER NOT NULL CHECK(score >= 0),
 max_score INTEGER NOT NULL CHECK(max_score > 0 AND score <= max_score),
 points_earned INTEGER NOT NULL CHECK(points_earned = 10 + 2 * score),
 completion_time TEXT NOT NULL
);
CREATE INDEX idx_results_student ON activity_results(student_id);
```
Use parameterized queries and API integer validation. Production sessions use maxScore=5; generic storage permits future positive maxima. No separate reward, report or question table. IndexedDB `cerialearn-local` version 2, existing store `progressRecords`, keyPath `result.attemptId`, index `syncStatus`. Wait for transaction completion. Preserve immutable payload and sync metadata. Local records retained; no automatic deletion in prototype.

## 6. REST API
GET /api/students: public 200 array of active StudentProfile. GET /api/progress?studentId=ST001 (protected): 200 array of ActivityResult for existing student, empty array when no results. POST /api/progress: ActivityResult JSON; 201 new record, 200 identical existing record, response {attemptId,status:'SYNCED'} only after commit. Validate UUID, existing active or archived student, nonempty identifier format, integer score/maxScore/points, score range, formula, canonical UTC timestamp. No hard-coded activity whitelist; this prototype cannot authenticate scores or verify activity existence independently. Canonicalize payload before comparison. Atomic insert-or-check transaction: same ID and identical fields confirms success; different payload returns 409 without overwrite. No check-then-insert race. Errors use JSON {code,message}; 400 invalid input, 404 unknown student on GET, 409 conflict, 429 rate limit if applicable, 5xx server error. Login throttling is required; see CP02 security contract below.

## 7. Synchronization
Trigger after local commit, app startup, online event. Single active worker per app instance; other tabs may still send concurrently, protected by backend idempotency. Five-second request timeout; retry transient network/timeout/429/5xx at 2,4,8,16,30 seconds then capped 30 seconds while app running; respect Retry-After if supplied. Scan all eligible PENDING records; one failed record must not block other records. Schedule earliest eligible retry; coalesce triggers and rescan if new work arrives while running. Reconnect triggers immediate eligible transient retries. Permanent 4xx/invalid response conflict: preserve PENDING, persist retryBlocked and error, expose error, do not automatically resend blocked records. Unexpected malformed success confirmation must not mark SYNCED; treat as protocol error. Confirm matching attemptId and status before markSynced; if local status update fails retry safely. Stop timers/listeners on teardown. No promise of background sync after app closes.

## 8. UML diagrams (Mermaid source)
### Detailed class relationships
```mermaid
classDiagram
Activity <|-- ColourRecognitionActivity
Activity <|-- NumberRecognitionActivity
Activity <|-- PictureMatchingActivity
LearningManager --> ActivityRegistry
ActivityRegistry --> Activity
LearningManager --> StudentProfile
LearningManager *-- LearningSession
LearningSession *-- LearningCard
LearningSession *-- Question
Question *-- LearningHint
Activity --> Question
Activity --> LearningCard
LearningManager --> FeedbackProvider
FeedbackProvider ..> AudioController
LearningManager ..> IRewardCalculator
IRewardCalculator <|.. RewardCalculator
LearningManager ..> IProgressRecorder
IProgressRecorder <|.. ProgressManager
LearningManager ..> ActivityResult
ProgressManager ..> ILocalStore
ProgressManager ..> ISyncManager
ILocalStore <|.. LocalStore
ISyncManager <|.. SyncManager
LocalStore --> LocalProgressRecord
LocalProgressRecord *-- ActivityResult
SyncManager ..> ILocalStore
SyncManager ..> IProgressApiClient
IProgressApiClient <|.. ProgressApiClient
ReportGenerator ..> IProgressApiClient
ReportGenerator ..> LearningReport
```
### Answer evaluation
```mermaid
sequenceDiagram
Child->>UI: Select answer
UI->>LearningManager: submitAnswer(optionId)
Note over UI,LearningManager: PRACTISE only
LearningManager->>Activity: evaluateAnswer(question, optionId)
Activity-->>LearningManager: correctness
LearningManager->>LearningManager: Guard and update first-attempt score
LearningManager->>FeedbackProvider: getFeedback(correctness, question hint)
LearningManager-->>UI: Publish state snapshot
UI-->>Child: Render visual feedback
opt Audio enabled
LearningManager->>FeedbackProvider: playFeedback() (non-blocking)
FeedbackProvider->>AudioController: Request context-bound audio
Note over AudioController: Apply master, channel, context and priority gates
end
```
### Guided learning
```mermaid
sequenceDiagram
Child->>UI: Select activity
UI->>LearningManager: startActivity()
LearningManager->>Activity: getQuestions(5)
Activity-->>LearningManager: structured questions
LearningManager->>Activity: getLearningCards(questions)
Activity-->>LearningManager: concept cards
Note over LearningManager: Prepare and retain essential assets
LearningManager-->>UI: LEARN snapshot
loop Manual card navigation
Child->>UI: Back or Next
UI->>LearningManager: navigate card
LearningManager-->>UI: Updated snapshot
end
Child->>UI: Start Practice or Skip
UI->>LearningManager: startPractice()
LearningManager-->>UI: PRACTISE snapshot
```
### Completion and synchronization
```mermaid
sequenceDiagram
LearningManager->>RewardCalculator: calculatePoints(score,maxScore)
LearningManager->>ProgressManager: recordResult(immutable result)
ProgressManager->>LocalStore: saveRecord(PENDING)
alt Local transaction commits
LocalStore-->>ProgressManager: committed
ProgressManager-->>LearningManager: saved locally
ProgressManager->>SyncManager: trigger sync
SyncManager->>ProgressApiClient: submitResult(result)
ProgressApiClient->>Express: POST /api/progress
Express->>SQLite: atomic insert or compare
alt Confirmed committed record
SQLite-->>Express: success
Express-->>ProgressApiClient: 200 or 201
ProgressApiClient-->>SyncManager: matching confirmation
SyncManager->>LocalStore: markSynced(attemptId)
else Failure
Note over SyncManager,LocalStore: Preserve PENDING; retry or block as appropriate
end
else Local transaction fails
ProgressManager-->>LearningManager: save error
Note over LearningManager: COMPLETING; retry same result
end
```
### Synchronization state
```mermaid
stateDiagram-v2
[*] --> PENDING: local commit
PENDING --> PENDING: failure or retry
PENDING --> SYNCED: confirmed backend storage and local status commit
```
### Session state
```mermaid
stateDiagram-v2
[*] --> IN_PROGRESS: assets ready
state IN_PROGRESS {
 [*] --> LEARN
 LEARN --> PRACTISE: start or skip
}
IN_PROGRESS --> ABANDONED: confirmed exit
IN_PROGRESS --> COMPLETING: PRACTISE final question solved and finish
COMPLETING --> COMPLETING: local save failed / retry
COMPLETING --> COMPLETED: local commit succeeds
COMPLETING --> ABANDONED: explicit discard after failed save
```
### ER diagram
```mermaid
erDiagram
STUDENTS ||--o{ ACTIVITY_RESULTS : completes
STUDENTS { 
 TEXT student_id PK
 TEXT display_name
 TEXT avatar
 TEXT archived_at
 TEXT created_at
 TEXT updated_at
 INTEGER version
}
ACTIVITY_RESULTS {
 TEXT attempt_id PK
 TEXT student_id FK
 TEXT activity_id
 INTEGER score
 INTEGER max_score
 INTEGER points_earned
 TEXT completion_time
}
```
### Package relationships
```mermaid
flowchart TD
subgraph Frontend
UI --> Learning
UI --> TeacherPortal
Learning -.-> Rewards
Learning -.-> Progress
TeacherPortal -.-> Progress
Learning -.-> SharedTypes
Progress -.-> SharedTypes
TeacherPortal -.-> SharedTypes
Progress --> LocalStorage
Progress --> Synchronization
Synchronization --> LocalStorage
Synchronization --> API
TeacherPortal --> API
Learning --> API
TeacherPortal --> AuthInfrastructure
Learning --> ProfileCache
ProfileCache --> IndexedDB
end
subgraph Backend
Routes --> Services --> Repositories --> Database
end
API -->|REST JSON| Routes
LocalStorage --> IndexedDB
Database --> SQLite
```
These are diagram sources, not verified rendered UML exports; package flowchart is a dependency overview, not strict UML notation.

## 9. Development organization
frontend/src/modules/learning/{activities,components,services,data,types,hooks}; rewards/RewardCalculator.ts; progress/ProgressManager.ts; teacher-portal/{reporting,student-management,components}; infrastructure/{local-storage/LocalStore.ts,synchronization/SyncManager.ts,api/ProgressApiClient.ts}; shared/types/ActivityResult.ts; App.tsx and main.tsx composition root. Learning data includes concept catalogues, question banks and selection policies; components include LearningCardView and GuidedFeedback. Local assets in frontend/public/{images,audio}. Backend src/{routes,services,repositories,database}, app.ts; database/schema.sql, seed.sql, connection.ts. tests/{unit,integration,e2e,quality}; docs/ as delivery plan. Interfaces live with owning contracts; avoid circular imports. Exact libraries/build tooling deferred to development planning.

## 10. Verification and design rationale
FR01 profile/session guards; FR02 registry; FR03 Activity, guided cards, structured selection and session scoring; FR04 FeedbackProvider and hints; FR05 RewardCalculator; FR06 local transaction and sync; FR07 ReportGenerator and synchronized history. QA01 UI criteria pending Phase 4; QA02 extension branch and unchanged unrelated modules with regression tests; QA03 180 input-to-visible-feedback measurements across three activities and online/offline conditions, all <=100 ms target, median/P95/max/pass rate, five correct and five incorrect per type per condition, include hint paint; separate audio measurement; validate Chromium traces against actual feedback paint, Event Timing alone is not proof. QA04 offline asset readiness, local commit, retry and idempotency. Record actual environment and results, not claims. Unit tests use injected fakes; integration tests use real IndexedDB/SQLite/API; E2E verifies workflow and failures. SRP, cohesion, abstraction, OCP, LSP and DIP supported by proposed contracts, not proven until implementation. Trade-offs: client scores untrusted, shared PIN and public progress submission; no real data, limited offline scope, retry complexity, simple SQLite deployment, fixed question bank.

## 11. Decisions and open items
DD01–DD15 from v0.1 retained: common question contract, temporary session, four session states, seven-field result, UUID, two SQLite tables, one IndexedDB store, three endpoints, client report aggregation, idempotency, capped backoff, single worker, local commit before success, retry metadata, file-level packages. DD16–DD23 approved in conversation before CP01: external-store React adapter, registry/common evaluation, injected interfaces, generic validation, immutable completion/guards, asset preload, five-second timeout and persisted permanent-error flag, paint-based performance protocol. DD01–DD23 and AC-FR07-07 approved by project requester; history uses existing synchronized records. CP01 integrates LD01–LD06, 45 questions, learning phase, concept cards, hints and structured selection. CP01 itself added no endpoint, schema or module; CP02 supersedes storage/API counts and expands the teacher module. LC-T01–LC-T10 verification pending. Exact UI, assets, instrumentation and team review pending. No application code executed or diagrams rendered.

## 12. CP02 normative detailed design
TD01–TD08 approved; the following supersedes conflicting historical DD decisions. Preserve all CP01 learning contracts and seven-field ActivityResult, LocalProgressRecord and sync algorithm.

### 12.1 Security and service contracts
Same-origin JSON, no-store for auth/teacher responses, no permissive CORS. Public GET /api/students returns active StudentProfile[] only (id/name/avatar); POST /api/progress existing validated idempotent contract, accepts known archived IDs. Protected GET /api/progress?studentId=... existing report contract now requires teacher session. POST /api/teacher/auth/login {pin:string} -> 200 session cookie; GET /api/teacher/auth/session -> 200 authenticated or 401; POST /api/teacher/auth/logout -> 204 revoke and clear cookie (idempotent). GET /api/teacher/students?status=active|archived|all; POST /api/teacher/students {displayName,avatar} ->201; PATCH /api/teacher/students/:id {displayName,avatar,version}; POST /api/teacher/students/:id/archive and /restore {version}; return updated admin profile/version. 400 validation, 401 missing/invalid/expired session or invalid PIN, 403 CSRF/origin, 404 unknown student, 409 stale version, 429 throttled, 5xx failure. No DELETE endpoint. Protected mutation requires session and CSRF token (login validates same-origin JSON and Origin); logout also protected against CSRF. No secrets in logs, URL, frontend bundle or localStorage. Session check on portal entry and each protected request; clear report/student admin state on 401, logout, expiry, offline transition; no-store and no service-worker caching of protected responses. Browser back must not reveal protected data; revalidate on pageshow. Other device sessions remain independent; logout current session only. Server checks expiry even if client timer bypassed. Do not count polling as meaningful idle activity; refresh session only on deliberate protected interaction. Offline lock clears local UI immediately but cannot guarantee server revocation; retry logout on reconnect before reopening portal, server expiry bounds residual risk.

Use Node crypto scrypt with random salt and constant-time comparison; configure hash outside repository. Generate 32 random bytes for opaque session token, store SHA-256 digest only. Session cookie host-only, Path=/, HttpOnly, SameSite=Strict, Secure on HTTPS. Localhost HTTP development exception only. Login returns CSRF token derived from session token with separate server secret (HMAC); session check returns same token for memory-only use. Require exact trusted Origin and token on protected mutations; login requires same-origin JSON. Logout idempotent for absent/expired session with origin validation; valid session requires CSRF token. Session lookup checks both deadlines, updates last_seen_at only for deliberate authorized activity, not polling. Rotate PIN by operator and revoke all sessions before serving new configuration. Rate limit atomically reserve attempt capacity before verification (including concurrent attempts); count all login attempts toward limits to avoid races, release successful reservation; bounded cleanup. This is a conservative refinement of failure-based thresholds. Trust proxy only when explicitly configured. Never log secrets.

Offline lock: immediately hide and clear protected data, set nonsecret persistent logout-pending flag; on reconnect obtain session/CSRF if still valid solely to revoke it, clear flag only after confirmed logout or confirmed expired session; then require PIN. If request fails stay locked. Server expiry bounds residual risk; no guarantee of remote revocation while disconnected. On reload/pageshow revalidate before showing protected data. Cancel/ignore stale responses after lock using request generation guard. No report cache or service-worker cache. Online idle UI locks at deadline; server remains authoritative.

```ts
interface ManagedStudentProfile extends StudentProfile { archivedAt: string | null; createdAt: string; updatedAt: string; version: number }
interface StudentProfileCache { profiles: StudentProfile[]; fetchedAt: string }
interface IStudentApiClient { listActive(): Promise<StudentProfile[]>; listManaged(status: 'active'|'archived'|'all'): Promise<ManagedStudentProfile[]>; create(input: {displayName:string;avatar:string}): Promise<ManagedStudentProfile>; edit(id:string,input:{displayName:string;avatar:string;version:number}): Promise<ManagedStudentProfile>; archive(id:string,version:number): Promise<ManagedStudentProfile>; restore(id:string,version:number): Promise<ManagedStudentProfile> }
```
StudentService validates and coordinates StudentRepository; TeacherAuthService verifies PIN and uses SessionRepository and throttle repository. ReportGenerator remains report-only. Student API client shared by Learning and Portal, no Learning→Portal dependency. Progress submission never requires teacher session.

### 12.2 Storage and migration
```sql
CREATE TABLE teacher_sessions (token_hash TEXT PRIMARY KEY NOT NULL, created_at INTEGER NOT NULL, last_seen_at INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE login_throttle (bucket_key TEXT PRIMARY KEY NOT NULL, window_start INTEGER NOT NULL, failure_count INTEGER NOT NULL CHECK(failure_count >= 0));
```
Timestamps for security are server epoch milliseconds. Migrate students in a transaction with backup and schema version; backfill timestamps at migration time and version=1, preserve IDs and foreign keys. No cascade delete. New student UUID server-generated. Trim 1–40 Unicode code points, reject control characters, avatar allowlist, duplicate names allowed. Versioned UPDATE in transaction; conflicting stale version 409; archive/restore already in desired state returns current profile without mutation. Create response lost: reload list before retry; no automatic POST retry (duplicate names allowed). Disable repeated submit while pending. Report uses current profile name. SQLite busy handling and parameterized SQL required.
IndexedDB v2 adds singleton studentProfileCache store (key activeRoster, profiles and fetchedAt); upgrade preserves progressRecords. Replace entire validated list atomically including empty list; fallback only on network/5xx, never malformed or unauthorized response. No cache means block start. Reconnect refresh, online start refresh, invalidate archived selection for future sessions, preserve started session and pending results. Cache is last-known, not immediate revocation. No offline cold start promise.

### 12.3 Architecture views and process diagrams
Use case: Child and Teacher unchanged; teacher authenticates, locks/logs out, lists/adds/edits/archives/restores students; report and management require valid session. Logical: four modules, original three functional dependencies retained with expanded teacher module; shared student and auth infrastructure dependencies added. Development: teacher-portal/reporting and student-management; infrastructure/auth, api/StudentApiClient, api/TeacherAuthApiClient, local-storage/StudentProfileCache; backend middleware, services, repositories, database/migrations. Physical: multiple browsers → same-origin HTTPS Express → SQLite; each browser independent IndexedDB. No new service.
```mermaid
sequenceDiagram
Teacher->>UI: PIN
UI->>Express: POST login
Express->>SQLite: Reserve throttle and create session after verification
Express-->>UI: Cookie and CSRF token
UI->>Express: Protected request
Express->>SQLite: Validate session and perform authorized operation
Express-->>UI: Result or 401/403
```
```mermaid
sequenceDiagram
Tablet->>Express: Load active roster
Note over Tablet: Offline, session already loaded
Teacher->>Express: Archive student with version
Express->>SQLite: Preserve student and history
Tablet->>Tablet: Save completed result PENDING
Tablet->>Express: Reconnect and submit result
Express->>SQLite: Accept known archived ID, atomic insert/check
Express-->>Tablet: Confirm SYNCED
Tablet->>Express: Refresh active roster
```
```mermaid
stateDiagram-v2
[*] --> LOCKED
LOCKED --> VERIFYING: PIN submitted online
VERIFYING --> LOCKED: failure
VERIFYING --> AUTHENTICATED: valid session
AUTHENTICATED --> LOCKED: logout / expiry / lock
AUTHENTICATED --> OFFLINE_LOCKED: network failure
OFFLINE_LOCKED --> LOCKED: reconnect and revoke or confirm expired
```
```mermaid
erDiagram
STUDENTS ||--o{ ACTIVITY_RESULTS : completes
TEACHER_SESSIONS {
 TEXT token_hash PK
 INTEGER created_at
 INTEGER last_seen_at
 INTEGER expires_at
}
LOGIN_THROTTLE {
 TEXT bucket_key PK
 INTEGER window_start
 INTEGER failure_count
}
```
Diagram sources not rendered. CP02-T01–T14 from CP02-change-proposal.md required; QA05 limited to teacher access control. Public roster and progress submission remain untrusted. No real data. Lecturer scope confirmation pending.

## 13. CP03 normative audio design
AD01–AD06 approved. audio-behaviour-specification.md v1.1 is normative for audio policy; it supersedes conflicting playback-only descriptions, not CP01 content or CP02 security. One app-scoped AudioController under infrastructure/audio; AudioPreferencesStore and AudioPlaybackPolicy; shared/components/AudioSettings.tsx. Existing FeedbackProvider methods delegate to controller. No new functional module or backend dependency. No changes to Question, LearningSession, ActivityResult, LocalProgressRecord, SQLite, IndexedDB or API contracts.

```ts
interface AudioPreferences {
  soundEnabled: boolean;
  bgmEnabled: boolean;
  bgmVolume: number;
  voiceVolume: number;
  sfxVolume: number;
}
```
Use localStorage key cerialearn.audio.v1; validate booleans and finite numeric gains (0–100), fallback to defaults for invalid fields, catch storage errors. Master and BGM default off, gains 20/60/30. Single source of truth; settings edits immediate; mute cancels current and queued playback, no stale replay on unmute. Route/visibility generation guard cancels obsolete async play/load callbacks. BGM only on three allowed navigation screens; stop before entering any other context; teacher PIN/Portal silent. Voice replaces previous voice, meaningful SFX sequenced without overlapping speech, incidental SFX suppressed. Celebration at most once per successful local commit, not on render/reload/sync; never await audio before publishing completion. Optional audio preload must not gate essential visual readiness. Retain successfully loaded assets for loaded offline session; catch media errors and play rejection. No new runtime TTS. Use native HTMLAudioElement initially; no mandated dependency.

```mermaid
sequenceDiagram
UI->>AudioController: setContext / setPreferences
AudioController->>AudioController: Cancel obsolete playback
FeedbackProvider->>AudioController: Request current-context feedback
AudioController->>AudioController: Check master, gain, route, priority
Note over UI,AudioController: Visual feedback and persistence never await playback
AudioController->>LocalAudio: Best-effort play
```
Use case: optional audio settings and replay within existing learning flow. Logical: shared audio infrastructure dependency only. Process: nonblocking playback after visual state publication; local commit gates celebration. Development: audio package and shared settings component. Physical: browser-local assets and localStorage; no new node. AU-T01–AU-T10 required; no actual test results.

## 14. Revision history
- v0.2: detailed design review.
- v1.0: DD01–DD23 and FR07 history clarification approved in conversation (approval recorded here).
- v1.1: CP01 integrated; separate learning phase, content contracts and updated diagram sources.

- v1.2: TD01–TD08 integrated; security, roster and offline lifecycle.
- v1.3: AD01–AD06 integrated; audio infrastructure and playback policy.

## 15. Final design normative amendments
DF02/03: extend LearningSession with currentSelectedOptionId?: string, currentHintVisible: boolean, currentCount: number, hasStartedPractice: boolean. Keep existing currentQuestionIndex, attemptsOnCurrentQuestion, currentQuestionCorrect and score untouched during review. Store all session state in LearningManager immutable snapshots; review resets only currentCardIndex/currentCount; resume switches phase without initializing practice. Count accepts only next block index while LEARN and number card active; guard stale card events, clamp to n; derive word and labels from count; reveal apple example at n. No count telemetry. Add reviewLearning(), resumePractice(), countBlock(index, conceptId), resetCount(), tryAgain() methods. Try Again only after COMPLETED, revalidate roster, create new UUID, fresh selection/asset preparation; previous immutable result retained. Fresh selection may coincidentally match previous. LogoHome delegates exit/lock guards; no navigation during active save. Failed save retry same result; explicit discard warning remains.
Content adapter: preserve question-bank.json raw; map stable option IDs from question ID and original index before shuffle; discriminated visual descriptor supports text/swatch/circle/image/quantity with asset and count, used by prompt, options and hints. Extend Question/AnswerOption/LearningHint and LearningCard only as necessary to render descriptors and number concept value. Validate every referenced asset, semantic correct value and concept resolution before integration. Keep generic Activity evaluation by option ID.
DF01: audio-behaviour-specification.md v1.1 supersedes section 13 playback ordering only. DF07: use exact reference.css cascade/tokens, shared LogoHome/CoinBadge/StudentIdentity/LiveCounter/CountBlock/RewardComposition; production semantic controls, focus management and reduced motion. Preserve Students default.

### 15.1 DF05 approved engineering contract
Public roster currently exposes only fictional ID/name/avatar. Proposed extension adds synchronizedPoints and reconciliation receipts ONLY for attempt IDs submitted by this browser; no public history, score, timestamps or teacher report. Public aggregate reveals learning participation; approved by requester for fictional demo only, not real data; team review pending. Keep existing GET /api/students for profile-only compatibility; add POST /api/students/coin-snapshot (12th operation), JSON {attemptIds:string[]} bounded (500 distinct UUIDs per request). Response {profiles: [{studentId,displayName,avatar,synchronizedPoints}], includedAttemptIds:string[], fetchedAt:string}. Read active roster, SUM(points_earned) and matching receipt IDs in one SQLite read transaction. Return receipts only for supplied IDs belonging to returned active profiles. No auth secrets; no-store; validate UUIDs and bound/rate-limit request. Public aggregate remains intentional privacy trade-off; UUID receipt membership is a limited disclosure, not authentication. Rejected alternatives: device-only totals and removing roster totals.
Client projection: snapshot aggregate + sum of locally committed records for student whose attempt IDs are NOT in that snapshot's includedAttemptIds, regardless of local PENDING/SYNCED flag. Never subtract or add solely on status transition. Capture all local committed IDs before snapshot request; new local commits after request are added unless receipt included; serialize snapshot refresh with local sync submission (pause new submissions, wait for in-flight request to settle; lost ack still reconciled by receipt). Across tabs/server races, snapshot may include a newly committed ID not requested: use a browser-wide coordination lock for commit/snapshot/sync or re-read local IDs after response and discard/retry snapshot if set changed. For >500 IDs, do not merge receipts from different aggregate snapshots: skip oversized refresh and display last known total with stale label; if no snapshot, display unknown total and local earned amount separately. Learning and sync continue. Production scaling out of scope. Cache snapshot and receipts atomically in existing studentProfileCache payload, retain progressRecords, no new store. On cache absence show unknown server total and local earned amount separately; stale label offline. Do not treat unknown as zero. Refresh on roster entry, reconnect, confirmed sync and completion; ignore out-of-order responses. Teacher report unchanged. Archived student may finish current attempt; use last-known total with stale label, refresh when restored. No mutable wallet or points column. SQL SUM uses existing records/index; no schema migration. Tests include lost response, duplicate sync, snapshot races, multi-device and archive. Approval recorded 7 December 2026. Section 16 fixes the implementation concurrency and validation contract.


## 16. Frozen DF05 implementation contract (v1.5)
- POST /api/students/coin-snapshot accepts exactly an attemptIds array of at most 500 distinct UUIDs; empty allowed. Reject malformed/oversized requests with 400, throttle with 429. Use bounded JSON body, parameterized SQL, no-store response, no teacher data. Aggregate and receipts must come from the same SQLite read transaction; SUM defaults to zero only for known active profiles with no results. fetchedAt is server UTC informational time, not a concurrency version.
- CoinSnapshot = {profiles: Array<{studentId:string; displayName:string; avatar:string; synchronizedPoints:number}>, includedAttemptIds:string[], fetchedAt:string}. Validate response shape, nonnegative safe integer totals, unique profile IDs, receipt subset of request. Reject invalid responses without replacing good cache.
- Extend existing activeRoster cache payload with optional coinSnapshot; preserve profile-only cache compatibility. Profile-only refresh must not erase last known coin snapshot or resurrect archived profiles in active roster. Coin snapshot must not overwrite a newer roster refresh: serialize roster refreshes and snapshot refreshes. Keep last-known archived selected-student projection in session memory only if needed.
- Use same-origin Web Locks for commit, sync submission and snapshot refresh across tabs, with bounded network timeout. Do not nest acquisition; release in finally. Snapshot lock covers local ID enumeration, request, validation and atomic cache replacement. Sync lock covers request and local acknowledgement update. Commit lock covers IndexedDB write only. If Web Locks unavailable, retain local learning and idempotent sync; disable fresh coin snapshot reconciliation and label cached totals stale or unknown. Test capability fallback. Do not silently use unsafe per-tab mutex.
- Every projection uses all locally committed records for that student not included in the exact cached snapshot, regardless of PENDING/SYNCED. Never prune records or receipts independently. No snapshot means show unknown server total and local earned separately. Failed refresh leaves cache intact. Recompute after local commit, cache replacement and cross-tab notification (BroadcastChannel or reread on focus); refresh on roster entry, reconnect, completion and sync confirmation, coalescing requests.
- Public aggregate and receipt membership intentionally disclose limited participation for fictional profiles. UUIDs are not credentials. Public progress submission is not proof of learner identity or score authenticity. No real student deployment under this contract. Protected reports remain unchanged.
- No SQLite migration, new IndexedDB store or ActivityResult change. Existing 11 REST operations retained plus this one.
