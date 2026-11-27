# MIG-189 - chronologie mensuelle reelle dans Apex Area

## Correspondance source -> cible

- Source : `TEMPLATE/gull/html/src/charts.apexAreaCharts.html`, panneau `#timeline-chart`, et `TEMPLATE/gull/html/src/assets/js/apexAreaChart.script.js`.
- La serie historique de prix est une demonstration. Les commandes de plage 1M/6M/1Y/YTD/ALL dans le HTML sont commentees et n'activent pas de comportement.
- Cible : `/charts/apex-area`, panneau 2, `ApexChartPage.jsx` et `InvoiceSalesLineChart.jsx`.
- Donnees : ventes mensuelles owner-scoped de factures payees; l'axe est aligne sur les douze mois UTC de l'annee.

## Lot

- Le panneau affiche la serie mensuelle reelle avec un remplissage en degrade et une table accessible.
- Aucun controle de plage inerte n'est ajoute, puisque les commandes correspondantes ne sont pas actives dans la source.
- Les panneaux de valeurs negatives, de zones empilees et de valeurs manquantes restent en attente de modeles metier compatibles.

## Validation

- `node --test apex-html-migration.test.mjs invoice-statuses.test.mjs charts-migration.test.mjs` : PASS, 8/8.
- `npm.cmd test` : PASS, 208/208.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- Revue visuelle responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente, hote navigateur indisponible.

## Statut

PARTIAL : trois panneaux sur six utilisent des ventes payees; trois variantes et la revue visuelle restent ouvertes.
