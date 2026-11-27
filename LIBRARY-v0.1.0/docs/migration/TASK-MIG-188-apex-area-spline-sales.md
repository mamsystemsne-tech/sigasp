# MIG-188 - panneau Apex Spline Area sur ventes payees

## Correspondance source -> cible

- Source : `TEMPLATE/gull/html/src/charts.apexAreaCharts.html`, panneau `Spline Area`, controle `#SplineArea` de `TEMPLATE/gull/html/src/assets/js/apexAreaChart.script.js`.
- La source utilise deux series horaires de demonstration; la variante demande une interpolation lisse.
- Cible : `/charts/apex-area`, panneau d'index 1, `ApexChartPage.jsx` et `InvoiceSalesLineChart.jsx`.
- Donnees : ventes mensuelles de factures payees du proprietaire connecte, deja utilisees par le premier panneau.

## Lot

- Le panneau spline affiche la meme serie metier owner-scoped que la zone simple, avec courbe de Bezier lisse et aire remplie.
- La seconde serie Gull de demonstration est retiree; le titre distingue la variante spline.
- Les donnees restent visibles dans le tableau accessible partage avec le graphique.
- Les autres panneaux Area restent ouverts : les valeurs negatives, les donnees manquantes et les autres series n'ont pas de contrats appropries; les interactions de plage de temps etaient commentees dans la source HTML.

## Validation

- `node --test apex-html-migration.test.mjs invoice-statuses.test.mjs charts-migration.test.mjs` : PASS, 8/8.
- `npm.cmd test` : PASS, 208/208.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- Revue visuelle responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente, hote navigateur indisponible.

## Statut

PARTIAL : deux panneaux sur six de la page Area partagent maintenant des donnees reelles; quatre variantes et la revue visuelle restent ouvertes.
