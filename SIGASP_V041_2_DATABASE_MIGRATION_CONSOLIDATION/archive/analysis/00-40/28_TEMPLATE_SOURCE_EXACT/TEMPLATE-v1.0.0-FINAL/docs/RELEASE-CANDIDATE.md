# Release candidate - 2026-08-28

## Included

- Formal TASK-000 preflight recorded in `docs/CODEX-PREFLIGHT.md`.
- API-backed feature screens for dashboard, invoices, inbox, calendar and chat.
- Removal of the obsolete `DashboardOverview`, `InvoiceViews`, `CalendarView`,
  `InboxView` and `ChatView` modules.
- A production-safe ESLint scope that excludes retained Gull reference assets.
- Jest configured through Next.js; Playwright scenarios are excluded from Jest.
- Deterministic root `.env` loading for NestJS, Knex and runtime PostgreSQL.
- Local CORS allowlist for both `localhost` and `127.0.0.1` development origins.

## Validated

- Web tests pass: 3 suites and 4 tests; API tests pass.
- Static/runtime source review confirms the obsolete feature components are not present in `apps/web`.
- PostgreSQL migration, seed and auth integration pass against Docker PostgreSQL 16.
- Web/API lint and the full application build pass.
- Production dependency audit passes with 0 vulnerabilities.
- Critical Playwright journeys pass: 5 passed and 1 intentional mobile skip.
- Browser inspection confirms live dashboard metrics at desktop and 390 px mobile width.

## Promotion blockers

1. Obtenir une comparaison pixel-level et une validation humaine complète contre les références Gull.
2. Effectuer les opérations Git de release dans un dépôt Git actif; ce workspace n'en expose pas les métadonnées.

No Git tag or commit was created.
