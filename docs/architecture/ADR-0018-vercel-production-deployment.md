# ADR-0018 — Production target Vercel

Date: 17 December 2026

## Status

Accepted target, external deployment gates open. The objective now names Vercel
as the production platform. This supersedes the earlier Docker/VM target for
production; Docker/Compose remains the local and image-security qualification
path.

## Decision

- Deploy `apps/web` as a Vercel Next.js project and `apps/api` as a separate
  Vercel NestJS project from the same monorepo.
- Use Vercel's native Next.js output and NestJS entrypoint detection. The API
  keeps its conventional `src/main.js` bootstrap and HTTP contract; no
  serverless adapter, route rewrite, or duplicate backend is introduced.
- Keep PostgreSQL external to Vercel. Runtime uses the restricted application
  role and TLS; the migration role remains in a protected migration job.
- Keep Vercel project IDs, domains, environment variables, and account settings
  in Vercel, not in Git. Production and preview environments use distinct
  databases and secrets.
- Preserve the standalone Next output only for local and Docker packaging; the
  Next config omits that output mode when `VERCEL` is set.

## Constraints

Vercel functions are concurrent and may scale to multiple instances. Pool sizes
must be limited against the database's connection cap, and API and database
regions should be colocated. No process-local worker or local-disk durability
is assumed. Production migrations remain a separate, approved Knex job.
Runtime Knex pool min/max and idle timeout are environment-configurable and
now applied to the production pool. The Vercel attachment helper documents
compatible pools such as `pg.Pool`; Knex's Tarn pool is not assumed compatible.
Use provider-side pooling when available and qualify suspend/resume, connection
counts, and latency on a linked Preview deployment.

## Consequences and gates

The Vercel account/team, Git project linkage, exact domains/CORS, PostgreSQL
provider and region, production secret values, migration automation, backup
and restore evidence, plan/cost, observability, and release ownership are not
available from this repository and remain external gates. See the
[Vercel deployment runbook](../operations/VERCEL-DEPLOYMENT.md).

The application build and route behavior can be verified locally; only a
linked Vercel preview/production deployment can qualify platform detection,
function limits, environment scopes, database connectivity, and final domain
behavior. No production-ready claim follows from this ADR.

## Requalification note - 17 December 2026

The `master` branch is published at `5d3b4d68f59e6da3e777cf7532c4a389680a92a4`.
Local standard and `VERCEL=1` Web builds pass. GitHub CI run #9 failed because
the PostgreSQL image included `krb5-libs 1.22.3-r0` with HIGH
`CVE-2026-137717`. The Dockerfile now pins `1.22.4-r0`, and the local rebuild
passes; a new remote CI scan remains required.
The production pool override bug is fixed and covered by environment tests:
the explicit `1/2/5000 ms` Vercel pool settings now reach Knex.
There is no Vercel project linked from this checkout, so no Preview or
production deployment has been qualified.

Pool sizing requalification: environment tests pass 13/13; an explicit Vercel configuration (min 1, max 2, idle timeout 5000 ms) is now passed to the production Knex/Tarn pool. A real Vercel Preview and provider-side connection behavior remain unverified.
