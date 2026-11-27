# MIG-092 - retour d'etat du stockage ToDo

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/toDo.html`, `TEMPLATE/gull/html/src/assets/js/todo.script.js` et variantes layout1-4 references par la matrice.
- Cible : `/todo`, `apps/web/components/todo/TodoPage.jsx`.

## Ecart et implementation

- Gull stocke les taches en localStorage; la cible faisait de meme, mais ne signalait pas un echec de lecture ou d'ecriture.
- Le composant presente maintenant un etat de chargement, confirme l'enregistrement local quand il fonctionne et explique quand le stockage est indisponible/illisible ou qu'une ecriture echoue.
- En cas de stockage indisponible, les modifications restent visibles dans la page mais ne sont pas annoncees comme persistees. Les donnees illisibles ne sont pas automatiquement remplacees.
- Aucun endpoint, partage entre comptes ou synchronisation n'est ajoute.

## Validation

- `node --test todo-migration.test.mjs`: PASS, 1/1; suite web (`npm.cmd test`): PASS, 174/174.
- Lint (`npm.cmd run lint`): PASS; build (`npm.cmd run build`): PASS, 115 routes.
- Matrice JSON et preuves `/todo`: PASS; `git diff --check`: PASS avec avertissements globaux de conversion LF/CRLF.
- Revue navigateur responsive/clavier aux six largeurs: toujours requise.

## Statut

PARTIAL en attendant la revue navigateur responsive/clavier.
