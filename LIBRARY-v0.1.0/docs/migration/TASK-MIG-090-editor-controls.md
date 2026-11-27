# MIG-090 - controles manquants de l'editeur riche

## Correspondance

- Source: `TEMPLATE/gull/html/src/editor.html` et `TEMPLATE/gull/html/src/assets/js/quill.script.js`.
- Cible: `/editor`, `apps/web/components/editor/RichTextEditorsPage.jsx`.
- Le lot complete uniquement la variante Full deja mappee par MIG-078.

## Implementation

- Ajout des commandes d'exposant, d'indice, d'augmentation et de diminution du retrait, presentes dans la barre Quill de la source.
- La ligne `/editor` de `route-matrix.json` indique ces commandes et leurs preuves de validation MIG-090; le statut reste en attente de revue navigateur.
- Les commandes utilisent l'edition locale existante; aucune dependance Quill, insertion HTML, persistance ou API n'est ajoutee.
- Les commandes liees aux liens, fichiers, images, video, formules et direction de texte restent desactivees faute de comportement cible defini.

## Validation

- Test cible (`node --test editor-migration.test.mjs`): PASS, 1/1.
- Suite web (`npm.cmd test`): PASS, 174/174; lint (`npm.cmd run lint`): PASS; build (`npm.cmd run build`): PASS, 115 routes.
- `git diff --check`: PASS; avertissements Git globaux de conversion LF/CRLF sur plusieurs fichiers suivis.
- Revue navigateur clavier et responsive: toujours requise avant de declarer la route migree.

## Statut

PARTIAL: commandes locales source completees pour exposant/indice/retrait; validation navigateur requise.
