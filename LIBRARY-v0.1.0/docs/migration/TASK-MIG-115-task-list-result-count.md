# MIG-115 - compteur de résultats Task Manager

## Correspondance

- Sources : `TEMPLATE/gull/html/src/task-manager-list.html` et les variantes `layout1` à `layout4`, dont le pied de tableau annonce les lignes affichées et le total.
- Cible : `/tasks/list`, `apps/web/components/tasks/TaskListPage.jsx`.
- API : `GET /api/tasks`, `apps/web/app/api/tasks/route.js`.

## Changement

- L’API renvoie le total correspondant aux mêmes filtres, en plus de la page de lignes et de `hasMore`.
- La requête de lignes et le comptage partagent le même `where` propriétaire et s’exécutent dans une transaction `RepeatableRead` pour conserver un même instantané.
- Le pied de page affiche la plage courante et le total, y compris l’état zéro; le compteur est annoncé via une région de statut.
- Après création sur la première page, les lignes et le compteur sont ajustés localement; les autres mutations rechargent la liste.

## Validation

- Test ciblé : 3/3 PASS; suite complète : 177/177 PASS; ESLint : PASS.
- Build Next.js : PASS, 116 routes. Matrice JSON et `git diff --check` : PASS (avertissements LF/CRLF uniquement).
- Revue visuelle et responsive navigateur : en attente.

## Limites

- Le modèle d’affectation d’équipe n’existe pas; les totaux reflètent uniquement les tâches visibles au propriétaire courant.
