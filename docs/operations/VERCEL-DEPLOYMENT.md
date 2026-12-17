# SIGASP production deployment on Vercel

Status: deployment configuration prepared; no Vercel project or production
deployment is connected from this checkout. GitHub `master` is published at
`5d3b4d68f59e6da3e777cf7532c4a389680a92a4`; CI run #9 failed at the Trivy
PostgreSQL image scan on `krb5-libs 1.22.3-r0` (HIGH `CVE-2026-137717`). The
Dockerfile now pins the fixed `1.22.4-r0`; the local image rebuild passed, and
a new remote scan is pending. Production remains NO-GO until the external gates
below pass and CI is green.

## Project topology

Create two Vercel projects from the same repository, as supported for monorepos:

| Project | Root Directory | Framework | Function |
|---|---|---|---|
| `sigasp-web` | `apps/web` | Next.js | SIGASP Web |
| `sigasp-api` | `apps/api` | NestJS | NestJS API from `src/main.js` |

Enable inclusion of files outside the root directory for both projects. The
workspaces and lockfile are at the repository root, and the Web tracing root
points there. Keep Git deployment wiring and project IDs in Vercel; do not
commit `.vercel` project metadata. The existing Nest bootstrap uses
`app.listen()` and the recognized `src/main.js` entry point, so no custom
serverless adapter or second API implementation is required.

In the Web project's production build, Next.js uses Vercel's native deployment
output. Local and Docker builds retain `output: "standalone"` for the existing
container packaging. No `vercel.json` override is needed for either framework.

## Runtime and build environment

Set the Node.js runtime to 22.x in both project settings. Configure the API
production environment with:

- `NODE_ENV=production`
- `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USER`, and
  `DATABASE_PASSWORD` for a reachable production PostgreSQL service
- `DATABASE_SSL=true` when required by the provider
- `DATABASE_POOL_MIN=1`, `DATABASE_POOL_MAX=2`, and
  `DATABASE_POOL_IDLE_TIMEOUT_MS=5000` as conservative starting values per
  function instance; qualify against provider limits and expected concurrency
- `JWT_ACCESS_SECRET` and `MFA_ENCRYPTION_KEY` as separate generated secrets
  of at least 32 bytes; MFA key must be 32 bytes encoded as base64url
- `CORS_ORIGINS` as the comma-separated exact HTTPS origins allowed to call the
  API, including the Web production domain

Do not copy values from `.env`, `.env.mvp.local`, an archive, or an old volume.
Do not add bootstrap credentials to Vercel runtime variables. Keep the
migration database role and password only in a protected migration job; they
must be distinct from runtime, JWT, and MFA secrets.

Set `NEXT_PUBLIC_SIGASP_API_URL=https://<api-production-domain>/api/v1` in the
Web production build environment. This value is embedded at build time. For
Preview deployments, use an isolated preview database/API and preview-specific
secrets. Do not direct preview code to the production database or expose
production bearer tokens to arbitrary branch deployments.

Place the API function in the same Vercel region as PostgreSQL where possible.
The starting `DATABASE_POOL_MAX=2` is a conservative configuration proposal,
not a capacity guarantee; measure connection counts and transaction latency
under representative load before production approval. The API now passes the
validated pool min/max and idle timeout settings through to Knex in production;
the Vercel runtime uses Knex/Tarn rather than a directly supported `pg.Pool`,
so use a provider-side connection pooler where available and verify real
function suspend/resume behavior with the selected PostgreSQL provider.

## Migrations and rollout

The API does not run migrations on startup. Apply forward-only Knex migrations
from a protected deployment job using the migration role, review the migration
plan, and deploy the API after the database change succeeds. Do not run
migrations from every preview build. Exercise backup/restore and rollback on a
production-like database before promoting the first release.

Before a release, qualify the Web and API project builds, real-browser/API/
PostgreSQL workflows, PostgreSQL RLS tests, `npm audit`, image/security checks
for the retained Docker release path, and a production-domain smoke test. Check
the API health route `GET /api/v1/health` and one authenticated workflow after
deployment without logging bearer tokens.

## External gates before deployment

1. The deployable commit is published on GitHub `master`; verify branch
   protection and required reviewers before connecting production deployment.
   Resolve the failed Trivy scan and produce a green CI run for the release SHA.
2. A Vercel account/team must create and link the two projects, authorize the
   Git provider, and set production/preview environment scopes.
3. Select and provision production PostgreSQL reachable from Vercel; approve
   provider, region/data residency, network controls, connection pooling,
   encrypted backups, retention, RPO/RTO, and restore ownership.
4. Approve custom Web/API domains, TLS, exact CORS origins, preview isolation,
   and the API rate/connection capacity for the selected Vercel plan.
5. Provision distinct production secrets in Vercel and the protected migration
   environment; revoke any credential found in historical Git before release.
6. Approve the Vercel plan and operating cost, observability/alert ownership,
   rollback procedure, incident response, and domain/account administration.

Vercel functions are not persistent VM processes. Do not rely on in-process
background workers, local disk, or long-running subscriptions for critical
work. The current MVP uses synchronous HTTP requests and PostgreSQL-backed
state; confirm that future scheduled/offline work remains compatible with this
execution model.

## References

- [Vercel monorepo projects](https://vercel.com/docs/monorepos)
- [NestJS deployment on Vercel](https://vercel.com/docs/frameworks/backend/nestjs)
- [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)
- [Vercel database connection management](https://vercel.com/kb/guide/connection-pooling-with-functions)
- [Vercel database pool attachment API](https://vercel.com/docs/functions/functions-api-reference/vercel-functions-package#database-connection-pool-management)
- [Vercel function limits](https://vercel.com/docs/functions/limitations)
