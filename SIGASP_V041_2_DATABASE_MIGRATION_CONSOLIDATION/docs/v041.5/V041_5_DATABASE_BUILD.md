# V041.5 — Full Database Build & SYSCOHADA Seed Governance

## Objective
Prepare the canonical database build pipeline from the selected SQL model and prevent non-official accounting or reference data from reaching a release.

## Gates
- canonical schemas and tables must be created from the authoritative SQL
- migrations must be reproducible from an empty database
- seeds must be deterministic and idempotent
- SYSCOHADA révisé reference data must be traceable to the supplied accounting guide
- non-official accounting account labels are release blockers
- migration and seed execution must be tested on a real PostgreSQL instance

## Status
NO-GO until live PostgreSQL execution proves DDL, constraints, indexes, seeds and rollback.
