# Reference implementation checkpoint

- Active branch reference/integration. Runtime candidate 7cda4cf integrates W01 through W05. Local workstream and integration commits are in REFERENCE-REPORT.md and the five member kits. Main is at e1e7b63. Isolated experiment/shape is at 4161961.
- T00 source import and T02 structural content audit ran. The three archive SHA-256 hashes, 107 asset hashes and 45 question mappings were checked. Asset licensing and pronunciation review remain open.
- T01 and W01-W05 source work is present, with the local npm/Node setup in README. The API uses Node's built-in SQLite, and the client uses IndexedDB v2 plus Web Locks where available. Separate npm workspaces and hosted CI are pending.
- T16-T17 evidence is in REFERENCE-REPORT.md, quality-evidence.json, acceptance-matrix.csv and ignored test-results. The local release gates are only partially verified. Human approvals and independent review remain open.
- T18 includes five implementation kits. No release tag, remote push or public deployment. Keep original archives and extracted media under local ignore rules. Team work and submission are tracked separately in TASKS.md.
