# MIG-166 - graphique combine des volumes et ventes Chart.js

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.chartsjs.html`, panneau Graphique combine.
- Cible : `/charts/chartjs`, `LegacyChartPage.jsx` et `InvoiceStatusCountPaidSalesChart.jsx`.
- Sources metier : factures owner-scoped emises cette annee et resume owner-scoped des factures payees.

## Lot

- Les colonnes montrent le nombre total mensuel de factures; la ligne montre les montants USD payes chaque mois.
- Les deux series sont visibles et decrites par un tableau accessible; aucun identifiant client n est selectionne.
- Quatre panneaux Chart.js restent a migrer.

## Validation

- Tests cibles : PASS, 1/1 (`other-chart-html-migration.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : six panneaux Chart.js sur dix utilisent des donnees reelles; la revue visuelle reste a faire.
