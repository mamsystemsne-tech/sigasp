# MIG-093 - disclosures accessibles du tableau de taches

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/task-manager-2.html` et `TEMPLATE/gull/html/src/assets/js/task-manager.js`.
- Cible : `/tasks/board`, `apps/web/components/tasks/TaskBoardPage.jsx`.
- La vue liste `/tasks/list` reste distincte et inchangee.

## Ecart et implementation

- La source rend les panneaux Search Task, Tasks et Team pliables via six fonctions `customToggle*`; la cible presentait ces panneaux comme sections statiques.
- Les trois panneaux conserves sont maintenant des disclosures commandes par boutons natifs, accessibles au clavier, avec `aria-expanded`, `aria-controls` et contenu replie retire de l'arbre d'accessibilite.
- Les exemples Gull Actions, assigners, revisions et statistiques restent omis car ils contiennent des actions ou valeurs fictives. Recherche et filtres ne pretendent pas fonctionner sans modele de taches.

## Validation

- `node --test task-manager-migration.test.mjs`: PASS, 1/1; suite web (`npm.cmd test`): PASS, 174/174.
- Lint (`npm.cmd run lint`): PASS; build (`npm.cmd run build`): PASS, 115 routes.
- Matrice JSON et preuve route: PASS; `git diff --check`: PASS, avec avertissements globaux de conversion LF/CRLF.
- Revue navigateur responsive/clavier : encore requise.

## Statut

PARTIAL en attente de la revue navigateur responsive/clavier.
