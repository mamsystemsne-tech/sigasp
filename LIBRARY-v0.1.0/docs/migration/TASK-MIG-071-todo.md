# MIG-071 — liste ToDo Gull

## Correspondance

- Source : `TEMPLATE/gull/html/src/toDo.html` et `TEMPLATE/gull/html/src/assets/js/todo.script.js`.
- Cible : `/todo`, page protégée `apps/web/app/(protected)/todo/page.js`, composant `apps/web/components/todo/TodoPage.jsx`.
- La source met explicitement ses éléments dans `localStorage`; la migration conserve donc le stockage navigateur et ne prétend pas synchroniser les tâches entre appareils ou comptes.

## Interactions

- Ajouter une tâche (texte limité à 240 caractères), la marquer faite/à faire et la supprimer.
- Les textes sont rendus par React comme texte, jamais injectés comme HTML.
- Liste vide sans tâche de démonstration, état de chargement, labels accessibles et contrôles clavier natifs.
- Un format de stockage versionné et une lecture tolérante aux données invalides évitent le rendu erroné d’un contenu local endommagé.

## Validation

- Source : lecture directe du HTML et du script.
- Tests ciblés (`node --test todo-migration.test.mjs legacy-route-aliases.test.mjs`) : PASS, 7/7.
- Suite web (`npm.cmd test`) : PASS, 159/159.
- Lint (`npm.cmd run lint`) : PASS.
- Build (`npm.cmd run build`) : PASS, 105 routes générées.
- `git diff --check` : PASS; avertissements Git uniquement sur conversion LF→CRLF de fichiers déjà modifiés.
- Contrôle visuel navigateur non revendiqué avant exécution.

## Statut

PARTIAL : comportement et contrôles automatisés migrés ; contrôle visuel aux largeurs 360, 390, 768, 1024, 1440 et 1920 px restant à effectuer.
