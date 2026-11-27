# MIG-119 - annonces accessibles du carrousel

## Correspondance

- Source : `TEMPLATE/gull/html/src/carousel.html` (contrôles, indicateurs, option de minuterie) et `TEMPLATE/gull/html/src/assets/js/carousel.script.js`.
- Cible : `/uikits/carousel`, `apps/web/components/uikit/CarouselShowcase.jsx`.

## Écart et changement

- La référence permet la navigation par boutons et indicateurs. La cible changeait le panneau visuellement, sans annoncer le nouveau panneau aux lecteurs d’écran.
- Les changements déclenchés par une commande utilisateur sont maintenant annoncés par une région `role="status"` polie et atomique. Les changements du timer ne sont pas annoncés, afin d’éviter des annonces répétées pendant le défilement automatique.
- Les commandes sans effet à une extrémité du carrousel sans boucle ne produisent pas d’annonce inutile.

## Validation

- Test ciblé (`node --test carousel-html-migration.test.mjs`) : PASS, 1/1.
- Suite web (`npm.cmd test`) : PASS, 179/179.
- ESLint (`npm.cmd run lint`) : PASS.
- Build (`npm.cmd run build`) : PASS, 116 routes.
- Revue navigateur avec lecteur d’écran et aux largeurs 360, 390, 768, 1024, 1440 et 1920 px encore requise.
- Revue navigateur avec lecteur d’écran et aux largeurs 360, 390, 768, 1024, 1440 et 1920 px encore requise.

## Statut

PARTIAL jusqu’à la validation navigateur/clavier et responsive.
