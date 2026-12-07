# CeriaLearn

CeriaLearn provides guided activities in colour, number, and picture recognition, with SQLite-backed teacher reports and IndexedDB progress for loaded offline sessions.

## Local setup

Use Node.js 24.14.0 and npm 11.9.0. A source checkout includes the application, a runtime asset manifest, and tests. The runtime needs a separately supplied copy of the authorized CeriaLearn Consolidated UI/UX Handoff v2.1. Keep the archive and its extracted design reference private.

```powershell
npm ci
Expand-Archive CeriaLearn-Consolidated-UIUX-Handoff-v2.1.zip .reference/CeriaLearn-Consolidated-UIUX-Handoff-v2.1
powershell -ExecutionPolicy Bypass -File scripts/configure-teacher.ps1
npm run setup -- .reference/CeriaLearn-Consolidated-UIUX-Handoff-v2.1
npm run dev
```

The setup script verifies all 107 files against the manifest and provisions ignored `public/assets` from the private handoff. Repeat `npm run setup` to validate an existing setup. The script preserves existing media and reports any corrupted file. It does not modify the database or credentials. Use `CERIA_MEDIA_PATH` to select a different local runtime directory. Redistribution clearance for the supplied assets remains open.

Use your own six-digit teacher PIN. The credential helper writes its salted hash and a random CSRF secret to a new ignored `.env`. Preserve an existing `.env`. Its origin must exactly match the browser origin. For the default development origin open http://localhost:5173. Reports opens after teacher authentication. Students remains available for roster management.

`npm run dev` starts the Vite frontend and Express backend together. For separate debugging use `npm run frontend` and `npm run server`. The backend defaults to loopback port 3000 and the frontend proxies `/api` and `/media`. Vite skips copying `public` into its output and Express serves the provisioned files through `/media`.

For a local production-style run, use `npm run build` followed by `npm run server`. Set `CERIA_ORIGIN` in `.env` to the actual origin used by the browser, such as http://localhost:3000 for loopback. The server migrates SQLite and seeds fictional learners on a fresh database.

## Verify

```powershell
npm run setup
npm run lint
npm run typecheck
npm run build
npm test
npm run test:e2e -- --workers=1
```

Browser tests use local Microsoft Edge, provisioned runtime media, and a temporary in-memory SQLite database. The visual comparison also needs the extracted private prototype in `.reference`. To compare with a baseline build, set `CERIA_VISUAL_BEFORE` to its local build directory. For the corrected production baseline, also set `CERIA_VISUAL_BEFORE_MODE=corrected-baseline` so the comparison expects equal desktop student-card widths. Captures and traces are written to ignored `test-results` directories.

See the [reference report](docs/execution/REFERENCE-REPORT.md), [acceptance matrix](docs/execution/acceptance-matrix.csv), and [member guides](docs/member-kits). The supervised assignment environment uses fictional data. Loaded sessions can continue offline and the teacher portal requires connectivity.
