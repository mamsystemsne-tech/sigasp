# MIG-073 — vues Task Manager

## Correspondances séparées

- `TEMPLATE/gull/html/src/task-manager-2.html` → `/tasks/board` → `apps/web/app/(protected)/tasks/board/page.js` et `components/tasks/TaskBoardPage.jsx`.
- `TEMPLATE/gull/html/src/task-manager-list.html` → `/tasks/list` → `apps/web/app/(protected)/tasks/list/page.js` et `components/tasks/TaskListPage.jsx`.
- Les deux pages sont protégées par le layout serveur commun et exposées séparément dans la navigation.

## Source et comportement repris

- La première source contient un panneau de recherche/filtre, catégories de tâches, groupe d’équipe et cartes de démonstration. Son script ouvre/ferme seulement six panneaux ; aucune création/sauvegarde de tâche n’est présente.
- La seconde source présente les colonnes description, priorité, dernière mise à jour, statut et membres affectés. Le gestionnaire de recherche est commenté ; le contrôle reload appelle une propriété invalide (`_card_body.reload()`). Les actions sur lignes restent des liens fictifs.
- Les deux vues ont une structure distincte avec une liste/table vide, sans utilisateurs, dates ou tâches d’exemple. La recherche non connectée est désactivée et les actions non prises en charge ne sont pas affichées.
- Modèle tâche, assignations multi-utilisateurs, droits d’édition et API restent à définir ; ces pages ne revendiquent pas de CRUD.

## Validation

- Tests ciblés (`node --test task-manager-migration.test.mjs legacy-route-aliases.test.mjs`) : PASS, 7/7.
- Suite web (`npm.cmd test`) : PASS, 161/161.
- Lint (`npm.cmd run lint`) : PASS.
- Build (`npm.cmd run build`) : PASS, 108 routes générées.
- `git diff --check` : PASS; avertissements Git de conversion LF→CRLF sur des fichiers déjà modifiés.
- Revue visuelle aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : non effectuée.

## Statut

PARTIAL : routes, structure, provenance et contrôles automatisés validés ; validation visuelle et contrat de tâches restent ouverts.
