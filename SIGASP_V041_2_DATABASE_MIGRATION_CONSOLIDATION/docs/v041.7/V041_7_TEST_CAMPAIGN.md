# V041.7 — AT01–AT12 / Rollback / Concurrency / Offline

This is the executable acceptance campaign required by the SIGASP dossier.

Each test must report `PASS`, `FAIL` or `BLOCKED` with evidence. A static matrix is not a test result.

Required evidence:
- PostgreSQL database identifier
- migration version
- test timestamp
- request/transaction identifiers where applicable
- before/after state
- rollback evidence
- concurrency conflict/result
- retry/idempotency evidence
