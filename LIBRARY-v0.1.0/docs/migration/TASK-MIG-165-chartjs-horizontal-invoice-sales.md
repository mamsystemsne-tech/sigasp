# MIG-165 - barres horizontales annuelles dans Chart.js

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.chartsjs.html`, panneau Barres horizontales.
- Cible : `/charts/chartjs`, `LegacyChartPage.jsx` et `InvoiceSalesHorizontalBarChart.jsx`.
- Source metier : factures payees de l annee du proprietaire authentifie.

## Lot

- Les montants mensuels sont representes en barres horizontales avec mois sur l axe vertical.
- Les valeurs et nombres sont issus du resume annuel owner-scoped et repris dans un tableau accessible.
- Cinq panneaux Chart.js restent a migrer.

## Validation

- Tests cibles : PASS, 1/1 (`other-chart-html-migration.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : cinq panneaux Chart.js sur dix utilisent des donnees reelles; la revue visuelle reste a faire.
