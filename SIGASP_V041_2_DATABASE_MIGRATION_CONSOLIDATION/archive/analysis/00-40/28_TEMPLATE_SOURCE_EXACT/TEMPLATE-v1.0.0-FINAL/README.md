# TEMPLATE — Gull → Next.js / NestJS

Reusable migration foundation for **Gull-layout-sidebar-large**.

## Stack

- Next.js / React / JavaScript JSX
- Tailwind CSS v4
- Material UI
- NestJS
- Knex / PostgreSQL-ready
- Jest / Playwright

## Workspace

```text
apps/web   → Next.js frontend
apps/api   → NestJS backend
packages/  → shared configuration/extensions
```

## Run

```bash
npm install
npm run dev
```

Frontend: `http://localhost:3000`  
API: `http://localhost:3001/api/health`

## Local PostgreSQL

```powershell
Copy-Item .env.example .env
docker compose up -d postgres
npm --prefix apps/api run db:migrate
npm --prefix apps/api run db:seed
```

The database setup, health check, migrations, and reset guidance are documented in [docs/POSTGRESQL-LOCAL.md](docs/POSTGRESQL-LOCAL.md).

## Foundation

The App Router owns one global `AppShell` containing the Gull sidebar-large proportions:

```text
desktop: 120px primary rail + 220px secondary rail = 340px
mobile:   90px primary rail + 190px secondary rail = 280px
```

## Migration workflow

```text
TASK-000
TASK-001 → TASK-004  source audit
TASK-005 → TASK-012  foundation
TASK-013 → TASK-024  UI migration
TASK-025 → TASK-036  API/integration
TASK-037 → TASK-045  quality/hardening
TASK-046 → TASK-050  initial audit/release history
TASK-051 → TASK-100 migration completion history
TASK-101 → TASK-120 release-candidate hardening history
TASK-121 → TASK-130 final validation and release gate

Current release status: **RELEASE CANDIDATE — NOT READY**. See `docs/codex/TASK-121-130.md` and `docs/audit/` for the current evidence and blockers.
```

See `AGENTS.md` and `docs/codex-tasks/` for the executable Codex workflow.
The current release gate remains in [`docs/audit/FINAL-AUDIT.md`](docs/audit/FINAL-AUDIT.md) and must be treated as the authoritative status for the active workspace state.
