# Auth user directory CRUD increment — 17 December 2026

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

Build, JavaScript-only check, API unit tests, Web client tests, mock browser
tests, and PostgreSQL integration tests must be recorded here after execution.
The local persistent MVP profile requires the new Knex migration to be applied
explicitly. A persistent profile migration is not a production migration
approval or backup/rollback rehearsal.

## Decision

These lifecycle rules use the explicit authorization in the objective to
implement missing CRUD routes and define missing rules. They remain limited to
the local MVP scope and require review during the tenant account-management
policy approval before production rollout.
