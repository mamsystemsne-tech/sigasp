# MIG-171 - lignes de ventes et statuts dans ECharts

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.echarts.html`, panneaux Simple Line et Multiple Lines.
- Cible : `/charts/echarts`, `LegacyChartPage.jsx`, `InvoiceSalesLineChart.jsx` et `InvoiceStatusMonthlyLineChart.jsx`.
- Sources metier : factures payees owner-scoped et factures owner-scoped regroupees par statut/mois UTC.

## Lot

- Le panneau simple montre le montant annuel paye par mois; le panneau multi-lignes compare les quatre statuts par mois.
- Les tableaux exposes aux lecteurs d ecran reprennent les nombres et montants correspondants.
- Les autres quatorze panneaux ECharts restent a migrer.

## Validation

- Tests cibles : PASS, 1/1 (`other-chart-html-migration.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : trois panneaux ECharts sur dix-sept utilisent des donnees reelles; la revue visuelle reste a faire.
