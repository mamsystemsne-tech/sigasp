# SIGASP production deployment on Vercel

Status: deployment configuration prepared; no Vercel project or production
deployment is connected from this checkout. Application commit
`d8f2497aaab03f6f314ae8d3b10d9d417e1b2739` passed CI run #13 with all 36 steps,
including Trivy after updating PostgreSQL security pins to BusyBox
`1.37.0-r35` and `krb5-libs 1.22.5-r0` to address HIGH `CVE-2026-137717`.
No production Vercel project is linked. Production remains
NO-GO until the external gates below pass.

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
   CI is green for the current SHA; preserve required checks and rerun CI for
   every release commit.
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

## Requalification - 23 December 2026

The current local HEAD matches published `origin/master` at
`d67d5e751150affff4ffddfcc9531d365f5c05a9`; GitHub Actions run #11
([50045215478](https://github.com/mamsystemsne-tech/sigasp/actions/runs/50045215478))
completed successfully with 36/36 steps. This does not qualify Vercel itself.
The checkout has no `.vercel/project.json`; no `vercel` CLI, process
`VERCEL_TOKEN`, or known Vercel CLI auth file was present during this check.
The browser access host was unavailable, so an existing signed-in Vercel
session could not be inspected. No Preview or production project is linked.

Local runtime requalification used the existing `sigasp-mvp-recovery` Compose
project and its named volume, with API/Web/PostgreSQL healthy on ports
30010/30011/55432. The configured local administrator completed HTTP login,
`GET /auth/me` as `ORG_ADMIN`, and logout. A separate bare `npm run dev` run
used the standard host database default `127.0.0.1:5432` and failed to connect
while the MVP database was on `55432`; README and environment-profile guidance
now distinguish these launch profiles. No database volume was deleted or reset.

GitHub Actions run #12 failed at the PostgreSQL image build: the pinned Alpine packages `busybox`/`busybox-binsh` `1.37.0-r34` and `krb5-libs` `1.22.4-r0` are no longer in the current v3.24 package index. A forced no-cache local build reproduced the failure. The Dockerfile now pins the currently indexed `1.37.0-r35` and `1.22.5-r0`; the forced no-cache local image build passes. Trivy and a new remote CI run must still confirm the security gate before reporting it green.
The package-pin correction is published at `d8f2497aaab03f6f314ae8d3b10d9d417e1b2739`. GitHub Actions run #13 (`51404472119`) passed 36/36, including all production image builds, Trivy, PostgreSQL integration, real-browser E2E, and restore/privilege assertions. A local Trivy 0.76.2 scan of the rebuilt PostgreSQL Alpine 3.24.4 image reported zero CRITICAL/HIGH findings with `--ignore-unfixed`. Vercel project linkage and production operations remain unqualified; production is still NO-GO.


MFA Web release qualification - 23 December 2026: commit 9b525a07 is published on master. GitHub Actions run #18 (51419476379) completed successfully with 36/36 steps. Local evidence for the commit: Web unit 43/43; mock/browser E2E 48/48; API/Web build; check:no-ts; git diff --check. The two MFA Web interactions use the already documented API routes and do not change persistence or OpenAPI. CI does not run a real-browser PostgreSQL scenario specifically for MFA recovery. No Vercel deployment is implied: project linkage, account authorization, production database, production secrets, domains/TLS, and operations remain gates.

Auth password-recovery UI follow-up (24 December 2026): local qualification for the current worktree passed Web unit 45/45, mock/browser E2E 50/50, API unit 88/88, build, `check:no-ts`, and `npm audit --omit=dev` (0 vulnerabilities). This is not a Vercel deployment. Rechecked from the workstation: `.vercel/project.json` is absent, `vercel` CLI is not installed, `VERCEL_TOKEN` is absent, and the computer-use browser bridge reports `browser access host is unavailable`. A Preview or production project cannot be linked from the current session. Do not add production DB, JWT, MFA, or migration secrets until the Vercel workspace and production PostgreSQL/operations decisions in this document are supplied and provisioned.


CI confirmation for host MVP profile docs (24 December 2026): GitHub Actions run #21 (51425617072), commit 2f3a0720, completed successfully. The validate job has 37/37 steps successful, 0 failed and 0 skipped. This CI run predates the password-recovery Web changes in the current worktree; those changes still require their own remote CI run.
