# CeriaLearn

CeriaLearn provides three guided learning activities and a PIN-protected teacher portal for fictional learners. The browser stores completed attempts in IndexedDB and synchronizes them to an Express API backed by SQLite.

## Run locally

Use Node.js 24.14.0 and npm 11.9.0. Keep the original design handoff ZIP in the checkout and extract it into .reference/CeriaLearn-Consolidated-UIUX-Handoff-v2.1. The application loads imagery and audio from that private copy. The ZIP and extracted media are ignored by Git pending licensing clearance.

```powershell
Expand-Archive CeriaLearn-Consolidated-UIUX-Handoff-v2.1.zip .reference/CeriaLearn-Consolidated-UIUX-Handoff-v2.1
npm ci
powershell -ExecutionPolicy Bypass -File scripts/configure-teacher.ps1
npm run server
```

Run `npm run dev` in a second terminal and open http://localhost:5173. The server migrates its SQLite database and inserts five fictional learners. The teacher setup prompts for a PIN and writes only its salted hash and a random CSRF secret to the ignored .env file.

To use a built client, run `npm run build` and run the same server with CERIA_ORIGIN set to http://localhost:3000 in .env. The local server binds to loopback. CERIA_MEDIA_PATH can point to an explicitly supplied local copy of the handoff's public/assets directory.

## Check locally

```powershell
npm run lint
npm run typecheck
npm run build
npm test
npm run test:e2e
```

Browser tests use local Microsoft Edge and the extracted private assets. They start a temporary HTTP server and an in-memory SQLite database with generated session secrets and a test-only PIN. Browser artifacts are written to the ignored test-results directory.

The [execution checkpoint](docs/execution/CHECKPOINT.md) and [acceptance matrix](docs/execution/acceptance-matrix.csv) track verification. The public APIs use fictional identities and assume a supervised assignment environment. The teacher portal is online-only and loaded learning sessions are the supported offline workflow.
