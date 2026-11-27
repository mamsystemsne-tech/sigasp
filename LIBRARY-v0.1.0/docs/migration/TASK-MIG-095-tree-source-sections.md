# MIG-095 - sections distinctes de la galerie jsTree

## Correspondance

- Source : `TEMPLATE/gull/html/src/layout3/jsTree.html`.
- Cible : `/uikits/tree`, `apps/web/components/uikit/TreeShowcase.jsx`.
- Source HTML comporte sept demos : HTML, inline data, data format, AJAX, lazy loading, callback data et interaction/events.

## Mise a jour

- La cible expose maintenant sept panneaux distincts qui correspondent chacun a une demo source.
- Les exemples HTML et donnees integrees ont des arbres locaux selectables; le format JSON et l'exemple de callback affichent le modele neutre de Gull.
- AJAX et lazy loading restent des etats non connectes et n'emet aucune requete.

## Validation

- Test cible (`node --test layout3-special-pages.test.mjs`): PASS, 2/2; suite web (`npm.cmd test`): PASS, 174/174.
- Lint (`npm.cmd run lint`): PASS; build (`npm.cmd run build`): PASS, 115 routes.
- Matrice JSON et preuve `/uikits/tree`: PASS; `git diff --check`: PASS avec avertissements Git LF/CRLF sur trois fichiers.
- Revue navigateur clavier et responsive : toujours requise.

## Statut

PARTIAL en attendant la revue navigateur responsive/clavier.
