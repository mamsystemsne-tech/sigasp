# Auth user directory CRUD increment â€” 17 December 2026

## Implemented

- `PATCH /api/v1/auth/users/:userId` updates `displayName` and/or `isActive`.
- `users:update` is granted to `ORG_ADMIN`; the API enforces RBAC independently
  of the Web controls.
- Mutations require `expectedVersion`; the server increments `users.version`
  and returns a conflict when the client version is stale.
- Tenant context, user row locks, session/refresh-token revocation, and the
  append-only audit event share one Knex transaction.
- Deactivation is denied for the current actor and the last active tenant
  administrator. Email and role assignment are immutable through this route.
- The Web directory supports renaming and activation/deactivation with a
  confirmation before deactivation and a refresh after a successful mutation.

## Evidence and remaining gates

Executed on 17 December 2026:

- `npm run build`: passed; 99 JavaScript files checked and Next.js production
  build completed.
- `VERCEL=1 npm run build --workspace @sigasp/web`: passed; Vercel mode builds
  without Docker standalone output.
- `npm run check:no-ts`: passed.
- `npm run test:unit`: 87/87 passed across 12 API unit test files.
- `npm run test:web`: 42/42 passed.
- `npm run test:e2e:web`: 47/47 passed, including versioned user rename.
- `scripts/test-postgres-integration-local.ps1`: 51/51 passed across 10 files
  on disposable PostgreSQL 16; this includes authorization, stale-version,
  deactivation/session-revocation, last-admin, RLS and audit coverage.
- `npm audit --omit=dev`: 0 vulnerabilities.
- Persistent local MVP profile: 27 migrations completed, none pending; the new
  migration is applied.

The local persistent profile migration is not a production migration approval
or backup/rollback rehearsal. GitHub CI run #10 on published commit `91624c6`
passed all 36 steps, including the fixed PostgreSQL image scan. Production
remains NO-GO pending the Vercel project, production database, secrets, domain,
backup/restore, RPO/RTO, observability and release ownership gates.

## Decision

These lifecycle rules use the explicit authorization in the objective to
implement missing CRUD routes and define missing rules. They remain limited to
the local MVP scope and require review during the tenant account-management
policy approval before production rollout.
