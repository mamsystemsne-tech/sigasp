# MIG-114 - taille de page de la liste de tâches

## Correspondance

- Sources : `TEMPLATE/gull/html/src/task-manager-list.html` et les variantes `layout1` à `layout4`, chacune avec son contrôle `Show`.
- Cible : `/tasks/list`, `apps/web/components/tasks/TaskListPage.jsx`.
- API : `GET /api/tasks` valide déjà `limit` de 1 à 100 et `offset` non négatif.

## Changement

- Ajoute le choix accessible de 15, 25, 50, 75 ou 100 lignes par page, avec 25 comme valeur initiale Gull.
- La taille choisie est envoyée à l’API; l’offset suit la taille et un changement ramène à la première page.
- La création d’une tâche respecte la taille visible choisie.
- Les données demeurent persistées et filtrées par propriétaire; aucune ligne Gull de démonstration n’est réutilisée.

## Validation

- Test ciblé : 3/3 PASS; suite complète : 177/177 PASS; ESLint : PASS.
- Build Next.js : PASS, 116 routes. Matrice JSON et `git diff --check` : PASS (avertissements LF/CRLF uniquement).
- Revue visuelle navigateur et contrôle responsive aux largeurs de l’AGENTS : en attente.

## Limites

- Gull affiche une pagination chiffrée statique dans ses lignes d’exemple; LIBRARY conserve sa pagination précédente/suivante basée sur les données réelles et `hasMore`.
- Les autres commandes Gull de partage et d’affectation restent exclues faute de modèle d’équipe et d’autorisations.
