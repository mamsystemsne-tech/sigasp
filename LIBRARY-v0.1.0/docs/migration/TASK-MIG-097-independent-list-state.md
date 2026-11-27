# MIG-097 - etat independant des exemples de listes

## Correspondance

- Source : `TEMPLATE/gull/html/src/lists.html`.
- Cible : `/uikits/lists`, `apps/web/components/uikit/ListPaginationShowcase.jsx`.
- La route de pagination reste distincte et n'est pas modifiee.

## Ecart corrige

- L'exemple statique « Liste simple » et l'exemple interactif « Elements selectionnables » partageaient le meme etat React. Selectionner un bouton modifiait aussi le style de la liste simple.
- La liste simple est maintenant statique, comme la source Gull; seul le groupe interactif possede son etat de selection et ses attributs `aria-pressed`.

## Validation

- Test cible (`node --test list-pagination-migration.test.mjs`): PASS, 1/1; suite web (`npm.cmd test`): PASS, 174/174.
- Lint (`npm.cmd run lint`): PASS; build (`npm.cmd run build`): PASS, 115 routes.
- Matrice JSON et preuve `/uikits/lists`, diff-check : a confirmer apres la mise a jour documentaire.
- Revue navigateur responsive/clavier : toujours requise.

## Statut

PARTIAL en attente de la revue navigateur responsive/clavier.
