# MIG-172 - barres simples et groupees dans ECharts

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.echarts.html`, panneaux Barres simples et Barres multiples.
- Cible : `/charts/echarts`, `LegacyChartPage.jsx`, `InvoiceSalesLineChart.jsx` et `InvoiceStatusStackedColumnChart.jsx`.
- Sources metier : factures payees et statuts de facture owner-scoped.

## Lot

- Le premier panneau trace les montants mensuels payes en colonnes; le second groupe les comptes mensuels par statut.
- Les composants presentent les donnees reelles et des tableaux accessibles.
- Douze panneaux ECharts restent a migrer.

## Validation

- Tests cibles : PASS, 4/4 (`other-chart-html-migration.test.mjs`, `invoice-statuses.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : cinq panneaux ECharts sur dix-sept utilisent des donnees reelles; la revue visuelle reste a faire.
