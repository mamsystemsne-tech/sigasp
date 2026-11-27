# MIG-176 - secteurs ECharts par statut de facture

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.echarts.html`, panneau Pie simple.
- Cible : `/charts/echarts`, `LegacyChartPage.jsx` et `InvoiceStatusPieChart.jsx`.
- Source metier : factures de l annee par proprietaire authentifie.

## Lot

- Le graphique circulaire indique le nombre de factures selon leur statut actuel.
- Legende et tableau accessible reprennent les comptes de la requete owner-scoped.
- Six panneaux ECharts restent a migrer.

## Validation

- Tests cibles : PASS, 4/4 (`other-chart-html-migration.test.mjs`, `invoice-statuses.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : onze panneaux ECharts sur dix-sept utilisent des donnees reelles; la revue visuelle reste a faire.
