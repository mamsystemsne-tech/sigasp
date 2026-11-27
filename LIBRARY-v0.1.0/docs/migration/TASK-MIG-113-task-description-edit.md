# MIG-113 - édition de la description des tâches

## Correspondance

- Sources : `TEMPLATE/gull/html/src/task-manager-list.html`, `TEMPLATE/gull/html/src/assets/js/task-manager-list.js`, `TEMPLATE/gull/html/src/task-manager-2.html` et `TEMPLATE/gull/html/src/assets/js/task-manager.js`.
- Cibles : `/tasks/list` et `/tasks/board`, rendues par `apps/web/components/tasks/TaskListPage.jsx` et `TaskBoardPage.jsx`.
- Contrat : `PATCH /api/tasks/[id]`; la validation Zod accepte une description nettoyée de 1 à 500 caractères et l’opération reste limitée au propriétaire connecté.

## Changement

- Les deux vues offrent une commande « Modifier » ouvrant un champ éditable, avec enregistrement et annulation accessibles au clavier.
- Une description vide ou supérieure à 500 caractères est refusée; les erreurs serveur restent annoncées et l’interface recharge les données après succès.
- Les options inertes « Edit Task » de Gull deviennent une modification réellement persistée. Les opérations de partage/assignation ne sont pas ajoutées.

## Validation

- Test ciblé : 3/3 PASS; suite complète : 177/177 PASS; ESLint : PASS.
- Build Next.js : PASS, 116 routes. Matrice JSON et `git diff --check` : PASS (avertissements LF/CRLF uniquement).
- Revue visuelle responsive et clavier dans un navigateur : en attente.

## Limites

- Revue navigateur aux largeurs 360, 390, 768, 1024, 1440 et 1920 px non effectuée : Chrome/Edge sont présents, mais l’interface d’automatisation `node_repl` requise par le skill computer-use n’est pas disponible dans cette session.
- Les options d’affectation Gull restent non modélisées.
