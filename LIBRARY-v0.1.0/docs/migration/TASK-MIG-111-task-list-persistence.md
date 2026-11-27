# MIG-111 - liste de tâches persistante et privée

## Correspondance

- Sources : `TEMPLATE/gull/html/src/task-manager-list.html` et `TEMPLATE/gull/html/src/assets/js/task-manager-list.js`.
- Cible : `/tasks/list`, `apps/web/components/tasks/TaskListPage.jsx`.
- Écran voisin : `/tasks/board`, `apps/web/components/tasks/TaskBoardPage.jsx`.

## Choix de périmètre

- Les lignes, membres et identités de démonstration Gull ne sont pas copiés.
- Les éléments créés sont des tâches personnelles appartenant à l’utilisateur connecté. La liste permet création, changement de priorité/statut, recherche, filtres, pagination et suppression confirmée.
- Les valeurs de priorité et statut proviennent des options visibles dans la source Gull.
- Les affectations d’équipe et la vue de cartes restent en attente d’un modèle de membres et de règles d’accès; elles font l’objet du lot MIG-112.

## Sécurité et données

- Prisma relie chaque tâche à son propriétaire avec suppression en cascade.
- Les requêtes API exigent une session serveur; les mutations vérifient l’origine et toutes les lectures/modifications/suppressions sont limitées au propriétaire.
- Zod valide les filtres, les champs et les identifiants; les champs supplémentaires du navigateur sont rejetés.
- Les mutations n’acceptent aucun identifiant de propriétaire fourni par le navigateur.

## Validation

- `npm.cmd --prefix apps/web run db:generate` : PASS.
- Migration locale additive `20261105120000_user_tasks` : PASS; appliquée à la base locale `library` sur `localhost:5432`.
- Smoke test Prisma local : création, visibilité limitée au propriétaire, modification inter-compte refusée et nettoyage des enregistrements temporaires : PASS.
- Test ciblé : 2/2 PASS; suite web : 176/176 PASS; ESLint : PASS.
- Build Next.js : PASS, 116 routes. `git diff --check` et validation JSON de la matrice : PASS (avertissements LF/CRLF uniquement).
- Revue visuelle clavier/responsive : PARTIAL jusqu’à vérification navigateur.

## Limites

- La colonne Responsable indique « Moi »; aucun mécanisme d’invitation, d’équipe ou de partage n’est créé.
- L’édition de la description reste à migrer dans un lot distinct.
