# MIG-182 - validation actuelle des vues Task Manager

## Correspondance source → cible

- `TEMPLATE/gull/html/src/task-manager-2.html` et `assets/js/task-manager.js` → `/tasks/board` → `apps/web/app/(protected)/tasks/board/page.js` et `apps/web/components/tasks/TaskBoardPage.jsx`.
- `TEMPLATE/gull/html/src/task-manager-list.html` et `assets/js/task-manager-list.js` → `/tasks/list` → `apps/web/app/(protected)/tasks/list/page.js` et `apps/web/components/tasks/TaskListPage.jsx`.
- Les sources des variantes `layout1` à `layout4` restent listées dans `route-matrix.json`; les deux pages cibles restent distinctes.

## Comportements et limites

- Les deux écrans sont protégés côté serveur et utilisent l’API `/api/tasks`, le modèle Prisma `Task`, ainsi que le filtre `ownerId` issu de la session authentifiée.
- Le tableau fournit recherche, priorité, statut, pagination, filtres de date Today/Yesterday/week/month/year selon les jours UTC, édition de description et suppression confirmée.
- La liste fournit recherche, priorité, statut, pagination, tailles 15/25/50/75/100, décompte du résultat filtré et édition/suppression persistantes.
- Les contenus de démonstration Gull sont écartés. L’affectation d’équipe n’est pas portée par le schéma : aucun modèle de membership ou de permissions d’équipe n’autorise à reproduire en sécurité les membres fictifs.
- Revue visuelle responsive demandée aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : non effectuée, l’hôte navigateur CUA n’étant pas disponible durant cet audit.

## Validation

- `node --test tasks-migration.test.mjs task-manager-migration.test.mjs task-date-range.test.mjs` depuis `apps/web` : PASS, 6/6.
- `npm.cmd test` : PASS, 201/201.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes générées.
- `git diff --check` : contrôlé avant les modifications documentaires; contrôle à répéter après édition.

## Statut

PARTIAL : persistance, contrôle propriétaire et comportements des deux vues sont couverts par les tests; l’affectation d’équipe et la revue visuelle restent ouvertes.
