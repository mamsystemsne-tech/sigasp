# Inventaire post-audit

**Date :** 2026-09-04

## Runtime officiel

- Frontend : `apps/web` (Next.js App Router).
- API : `apps/api` (NestJS/Knex).
- `template/` : absent du runtime.
- `Gull-layout-sidebar-large/` et `Gull-layout-sidebar-compact/` : sources de référence conservées hors runtime.
- `.migration/` : documentation et preuves de migration uniquement.

## Contrôles observés

- `package.json` racine utilise les workspaces `apps/web` et `apps/api`.
- Les assets runtime sont servis depuis `apps/web/public/gull-assets`.
- Les migrations et seeds PostgreSQL sont sous `apps/api`.
- Les tâches officielles 000 à 050 sont présentes sous `docs/codex-tasks`.
- Les nouveaux contrôles sont `scripts/check-assets.mjs` et `scripts/final-audit.mjs`.

## Écarts encore ouverts

- Le dépôt de travail contient des artefacts locaux (`node_modules`, `.next`, `test-results`, `.env`) qui doivent être exclus du package et empêchent un audit final PASS tant qu’ils existent dans le workspace.
- Le packaging doit être durci et testé sur une archive extraite.
- Les rapports historiques qui déclarent `PRODUCTION READY` doivent être considérés comme historiques jusqu’à nouvelle exécution des validations.
