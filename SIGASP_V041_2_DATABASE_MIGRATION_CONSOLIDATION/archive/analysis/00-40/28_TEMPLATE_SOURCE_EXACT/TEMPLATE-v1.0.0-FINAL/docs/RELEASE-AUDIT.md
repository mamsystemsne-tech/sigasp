# Release audit — TASK-046 to TASK-050

Date: 2026-08-28

## Overall status

**PARTIAL for release.** Database integration, build, lint, unit tests and
critical authenticated E2E journeys are now validated. A pixel-level visual
comparison and repository Git metadata remain unavailable in this workspace.

TASK-000 preflight is now formally recorded as PASS in
`docs/CODEX-PREFLIGHT.md`; the repository structure, target stack, migration
sources and available test layers are inventoried there.

The MUI hydration mismatch observed during the browser smoke test was removed
by keeping the theme provider and moving the reset responsibility to
`apps/web/app/globals.css`; the client-side `CssBaseline` mount was removed.

## TASK-046 — Visual audit

**PARTIAL.** Static review confirms the shared AppShell, Sidebar, Topbar, Gull
assets, responsive Tailwind breakpoints and migrated priority routes are
present. Dashboard v1 now includes the reference composition's annual sales
bars and country distribution alongside live API metrics. The critical E2E
suite validates sign-in, dashboard visibility, mobile sidebar behavior and
supported-width overflow. Browser inspection confirms live metrics at desktop
and 390 px mobile width without horizontal overflow. Exact pixel parity remains
documented as a follow-up because the archived Gull capture uses a different
historical shell, typography and data model.

## TASK-047 — Automated audit

**PASS for the executed scope.** Static audits found no `authenticated = true`,
no application `knex.raw`, and no legacy framework import in runtime source.
Matches for `console.log`, Angular, jQuery and Bootstrap are confined to
preserved Gull assets, archive code, or the API build message. Dependency
resolution and the production audit report zero vulnerabilities. Unit tests,
lint, build, PostgreSQL integration and the complete Playwright suite pass
(5 passed, 1 intentional mobile skip).

## TASK-048 — Documentation

**PASS.** Architecture, API contracts, PostgreSQL/Docker workflow,
hardening notes, mock audit, source/asset manifests and implementation
inventory are present and consistent with the implemented target stack.

## TASK-049 — Release candidate

**PARTIAL.** No tag or commit was made. Build, lint, unit tests, database
migration/seed and critical Playwright validation are successful; full visual
signoff and Git-based release bookkeeping remain pending.

## TASK-050 — Final acceptance

**Status: PARTIAL.** Runtime validation with Docker/PostgreSQL and Playwright
is now successful. Final acceptance still requires visual signoff and
repository-level release bookkeeping. The obsolete feature components are removed from `apps/web`;
the remaining extracted `DashboardOverview` is preserved source-audit data and
is not part of the runtime.

Latest validation: unit tests PASS, production build PASS, PostgreSQL auth
integration PASS, and critical Playwright E2E PASS (5 passed, 1 intentional
mobile skip).

### Required commands

```powershell
docker compose up -d postgres
npm install
npm --prefix apps/api run db:migrate
npm --prefix apps/api run db:seed
npm run lint
npm run test
$env:RUN_DB_INTEGRATION = "true"; npm --prefix apps/api run test:integration
npm run build
npm --prefix apps/web exec playwright test
```
