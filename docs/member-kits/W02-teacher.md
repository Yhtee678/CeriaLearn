# W02 Security and teacher portal

Base `ec21fcb`, head `409c15b`, integration `c9b1bea`. Run `git diff ec21fcb..409c15b`. This branch needs W01's migrated tables. The teacher screens and client report calculation are in W05 (`client/teacher.tsx` and `client/report.ts`).

- `server/teacher.ts` verifies salted PIN hashes, reserves throttle capacity, stores token digests, checks both expiry limits and validates Origin/CSRF. It handles versioned roster writes and protected history.
- Follow README to set a local PIN. Test a failed login, direct protected reads, stale version, archive/restore and logout replay. Review scope before using any learner data.
- `npm test -- -t "teacher security"` ran the API checks. The browser regression also passed profile management and synchronized report access. Check global throttling, HTTPS and secret handling independently before release.

The v8.9 restoration moves Home and Lock Portal to the shared header and restores the Students, Reports, profile form and archive confirmation presentation. The production navigation amendment opens Reports after authentication. The Students tab remains available. PIN visibility control, live roster/report data, and lock/revocation behavior follow the existing engineering requirements.

## Release-readiness handoff

The final portal lives in client/teacher/TeacherPortal.tsx. Its transport is in teacherApi.ts and reports render through ReportsPanel.tsx. Use your own local PIN, demonstrate Reports on sign-in, then add and archive a fictional learner in Students. Show a stale version conflict and lock the portal to verify protected content clears. Use npm test for the direct authorization checks.
