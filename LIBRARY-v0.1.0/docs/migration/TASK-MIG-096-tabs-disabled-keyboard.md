# MIG-096 - onglet desactive et navigation clavier

## Correspondance

- Sources : `TEMPLATE/gull/html/src/tabs.html` et `TEMPLATE/gull/html/src/bootstrap-tab.html`.
- Cibles distinctes : `/uikits/tabs` et `/uikits/bootstrap-tabs`, rendues par `apps/web/components/uikit/TabsShowcase.jsx`.

## Ecart corrige

- Le groupe Bootstrap "Navigation avec lien desactive" exposait l'onglet "Desactive" comme une selection active normale.
- Ce tab est maintenant marque `aria-disabled`, ignore au clic, retire de l'ordre de tabulation, et les fleches/Home/End passent seulement par les tabs activables.
- Les deux routes et leurs autres variantes restent distinctes; aucune navigation externe/source factice n'est ajoutee.

## Validation

- Test cible (`node --test tabs-html-migration.test.mjs`): PASS, 1/1; suite web (`npm.cmd test`): PASS, 174/174.
- Lint (`npm.cmd run lint`): PASS; build (`npm.cmd run build`): PASS, 115 routes.
- Les deux lignes de matrice pointent vers la preuve MIG-096; validation JSON et diff-check : a confirmer apres la mise a jour.
- Revue navigateur clavier et responsive : toujours requise.

## Statut

PARTIAL en attente de la revue navigateur clavier/responsive.
