# TASK-000 - Codex Bootstrap / Preflight

Date: 2026-08-25

## Status

**PASS - READY_FOR_TASK_001**

Le depot est identifiable et les sources necessaires a la migration sont
presentes. Aucun code applicatif n'a ete modifie par ce preflight et aucune
migration DB ni commande destructive n'a ete executee.

## Repository

- Root: `C:\Users\OUSSEINI\Desktop\TEMPLATE`
- Git: non detectable depuis l'environnement courant; branche, historique et
  `git status` restent non verifies.
- Instructions trouvees: `AGENTS.md`, `.github/copilot-instructions.md`.

## Sources found

- `Gull-layout-sidebar-large/`
- `Gull-layout-sidebar-compact/`
- `assets/`
- `template/gull/`
- Sources et assets Gull conserves pour la tracabilite.
- Aucun archivage ZIP/TAR requis pour poursuivre; les sources extraites sont
  disponibles dans le workspace.

## Migration documentation

- `docs/MIGRATION-EXECUTION-PLAN.md`
- `docs/codex-tasks/` avec TASK-000 a TASK-050
- `docs/SOURCE-MANIFEST.json`
- `docs/ROUTE-MAP.json`
- `docs/ASSET-MANIFEST.json`
- `docs/IMPLEMENTATION-INVENTORY.json`
- `docs/API-CONTRACTS.md`

## Target stack

- Next.js: present in `apps/web/package.json`
- React / React DOM: present in `apps/web/package.json`
- Tailwind CSS: present in `apps/web/package.json`
- MUI / Emotion: present in `apps/web/package.json`
- NestJS: present in `apps/api/package.json`
- Knex: present in `apps/api/package.json`
- PostgreSQL driver `pg`: present in `apps/api/package.json`
- Playwright: present in `apps/web/package.json`
- JavaScript / JSX: architecture cible respectee; aucun TypeScript requis.

## Existing applications

- Frontend: `apps/web/`, Next.js App Router
- Backend: `apps/api/`, NestJS
- Database: PostgreSQL via Knex et `docker-compose.yml`
- Shared workspace scripts: `package.json`

## Existing tests

- Web Jest / Testing Library: present
- API Jest: present, integration PostgreSQL optionnelle
- Playwright: present avec projets desktop et mobile
- Registry audit: `template/scripts/audit-gull.js`
- Screen audit: `template/scripts/audit-screens.mjs`

## Blocking issues

- Docker Desktop est encore en cours d'installation; PostgreSQL, migrations,
  seed et integration DB ne sont pas encore executables.
- Chromium est disponible pour Playwright, mais les parcours authentifies
  dependent de l'API et de PostgreSQL.
- Git n'est pas detectable depuis cet environnement.
- Ces blockers n'empechent pas les audits statiques, lint, tests unitaires et
  builds deja valides.

## Recommended next task

- Continuer TASK-001 a TASK-048 pour les audits documentaires, UI et qualite
  independants de la DB.
- Reprendre TASK-027, TASK-040, TASK-041, TASK-047 et TASK-049 des que Docker
  Desktop est demarre.
- Ne pas declarer TASK-049 ou TASK-050 PASS avant migrations, seed,
  integration PostgreSQL et Playwright authentifie.
