# MIG-098 - pause accessible du carrousel temporise

## Correspondance

- Source : `TEMPLATE/gull/html/src/carousel.html` (options de defilement automatique, pause et clavier).
- Cible : `/uikits/carousel`, `apps/web/components/uikit/CarouselShowcase.jsx`.

## Ecart corrige

- Le timer automatique continuait de faire defiler les panneaux pendant une preference systeme de mouvement reduit ou pendant que l'utilisateur naviguait au clavier dans le carrousel.
- Les variantes temporisees suspendent maintenant le timer sous `prefers-reduced-motion: reduce` et tant que le focus reste dans le carrousel. Une indication explique l'etat; le timer reprend lorsque le focus sort ou que la preference change.
- Les huit demonstrations restent distinctes; aucun visuel produit fictif n'est ajoute.

## Validation

- Test cible (`node --test carousel-html-migration.test.mjs`): PASS, 1/1; suite web (`npm.cmd test`): PASS, 174/174.
- Lint (`npm.cmd run lint`): PASS; build (`npm.cmd run build`): PASS, 115 routes.
- Matrice JSON, preuve `/uikits/carousel` et `git diff --check`: PASS; Git signale des conversions LF/CRLF sur neuf fichiers suivis.
- Verification navigateur des timers, preference OS et focus clavier : toujours requise.

## Statut

PARTIAL en attente de la verification navigateur du timer, du mouvement reduit et du focus.
