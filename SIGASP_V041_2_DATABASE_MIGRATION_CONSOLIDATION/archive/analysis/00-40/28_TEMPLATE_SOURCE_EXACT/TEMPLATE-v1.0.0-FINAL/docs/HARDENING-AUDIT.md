# Hardening audit — TASK-042 to TASK-045

Date: 2026-08-28. Static and local runtime review completed. Docker/PostgreSQL integration is validated; Git metadata is unavailable in this workspace.

## TASK-042 — Security

- Passwords use Node `scrypt` with a per-password random salt; session credentials are random, stored only as SHA-256 hashes, expire after seven days, and can be revoked.
- Protected resources are filtered by their authenticated owner. Current resource services resolve cross-owner access as `404` to avoid disclosure; this behavior is covered by `apps/api/test/invoices.service.spec.js`.
- The API uses Knex query builder only; no application `raw()` call or SQL string interpolation was found.
- Production now refuses to start without `DB_PASSWORD`; development’s `postgres` fallback is local-only.
- API responses now set clickjacking, MIME-sniffing, referrer and permissions-policy headers. CORS allows only the explicit local web origins.
- The frontend retains a session bearer token in `localStorage` solely for transport. It is not an authorization authority; a future cookie-based session transport is a hardening opportunity for XSS defense.
- Input helpers enforce non-empty strings, length limits, email format, and bounded pagination before repository access. No `authenticated = true` shortcut or application `console.log` was found in the runtime source; matches in preserved assets and the build script are non-runtime references.

## TASK-043 — Dependencies

The direct dependencies are justified by the selected stack: Next/React/MUI/Emotion for web; Nest, Knex, PostgreSQL driver, dotenv and RxJS for API; Jest, Testing Library, ESLint and Playwright for quality. `npm ls --depth=0` confirms the two workspaces and their resolved dependencies, and the production audit reports zero vulnerabilities. The legacy manifests under `Gull-layout-sidebar-*` and `template/gull/html` belong to preserved source/reference trees, not the root workspace runtime.

## TASK-044 — Legacy cleanup

Angular, jQuery, Bootstrap, legacy ECharts and other Gull-era code occur in preserved archive/source directories and public assets. Runtime imports in `apps/web` and `apps/api` use the target stack; no legacy package is declared in either runtime manifest. No source archive was removed to retain migration traceability, and no unused runtime legacy element was identified for safe deletion.

## TASK-045 — Performance

API collection queries are paginated where appropriate and dashboard aggregation uses four independent aggregate queries rather than per-row queries. The main UI data modules fetch once per mounted view. The Next configuration currently opts images out of optimization, but bundle/image impact cannot be measured without `npm run build`; no unmeasured optimization change was introduced.

The production build now completes successfully; image optimization remains a documented follow-up for a future performance pass.

## Validation status

- Static audit: PASS
- `npm install`: PASS, 0 vulnerabilities reported
- `npm ls --depth=0`: PASS, workspaces et dépendances résolues
- `npm audit --omit=dev --audit-level=high`: PASS, 0 vulnerabilities
- `npm run lint`: PASS (web lint)
- `npm run test`: PASS, 2 active suites and 2 tests; 1 integration suite skipped
- `npm run build`: PASS (web build completed without reported errors)
- `docker compose up -d postgres`: PASS, PostgreSQL 16 healthy
- `npm --prefix apps/api run db:migrate`: PASS
- `npm --prefix apps/api run db:seed`: PASS
- `RUN_DB_INTEGRATION=true npm --prefix apps/api run test:integration`: PASS
- Critical Playwright E2E: PASS, 5 passed and 1 intentional mobile skip
- `git diff --check`: BLOCKED, git unavailable
