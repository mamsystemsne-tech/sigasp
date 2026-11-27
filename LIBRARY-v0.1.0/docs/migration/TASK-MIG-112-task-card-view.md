# MIG-112 - vue de cartes du Task Manager Gull

## Correspondance

- Sources : `TEMPLATE/gull/html/src/task-manager-2.html` et `TEMPLATE/gull/html/src/assets/js/task-manager.js`.
- Cible : `/tasks/board`, `apps/web/components/tasks/TaskBoardPage.jsx`.
- Données : API propriétaire `/api/tasks` et `/api/tasks/[id]` livrée avec MIG-111.

## Changement

- Les cartes utilisent les tâches persistées de l’utilisateur connecté, avec pagination, recherche et filtres Gull « All / Active / Closed » et « By priority ».
- La priorité et le statut d’une carte sont modifiables et enregistrés par l’API; le serveur vérifie la session et limite chaque mutation au propriétaire.
- Le lien de création et la liste détaillée conduisent à `/tasks/list`.
- Les cartes, membres et identités Gull fictifs sont omis. La source est une galerie de cartes, pas un tableau Kanban; aucune interaction de glisser-déposer n’est inventée.

## Validation

- Test ciblé : 3/3 PASS; suite web : 177/177 PASS; ESLint : PASS.
- Build Next.js : PASS, 116 routes. Matrice JSON et `git diff --check` : PASS (avertissements LF/CRLF uniquement).
- Revue visuelle clavier/responsive : PARTIAL, navigateur non vérifié dans ce lot.

## Limites

- Les tâches restent personnelles; aucun partage, membre ou responsable externe n’est simulé.
- L’édition de description et les filtres par responsable ne sont pas fournis par le modèle actuel.
