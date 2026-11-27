# MIG-187 - variantes mensuelles du graphique Apex Column

## Correspondance source -> cible

- Source : `TEMPLATE/gull/html/src/charts.apexColumnCharts.html`, cinq panneaux de colonnes.
- Cible : `/charts/apex-column`, `ApexChartPage.jsx` et `InvoiceStatusStackedColumnChart.jsx`.
- Source metier : ventes de factures payees pour le panneau initial, puis statuts mensuels des factures de l'utilisateur connecte.

## Lot

- Panneau 0 conserve les ventes payees mensuelles (MIG-140).
- Panneau 1 utilise les totaux mensuels avec etiquettes.
- Panneau 2 utilise les statuts empiles.
- Panneau 4 utilise les totaux mensuels en colonnes distribuees par couleur.
- Les graphiques de statut montrent une table accessible et les mois sans facture restent a zero.
- Panneau 3 (valeurs negatives) reste vide faute de contrat pour notes de credit ou autre mesure negative.

## Validation

- `node --test apex-html-migration.test.mjs invoice-statuses.test.mjs charts-migration.test.mjs` : PASS, 8/8.
- `npm.cmd test` : PASS, 208/208.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- Revue visuelle responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente, hote navigateur indisponible.

## Statut

PARTIAL : ventes plus trois variantes sur cinq panels; le panneau negatif et la revue visuelle restent ouverts.
