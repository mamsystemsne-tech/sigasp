# MIG-175 - aires ECharts a partir des ventes mensuelles

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.echarts.html`, panneaux Aire simple et Aire pleine.
- Cible : `/charts/echarts`, `LegacyChartPage.jsx` et `InvoiceSalesLineChart.jsx`.
- Source metier : factures payees de l annee du proprietaire authentifie.

## Lot

- Le premier graphique utilise une aire remplie avec opacite legere; le second une aire pleine plus marquee.
- Les deux reemploient le resume owner-scoped et son tableau accessible de nombres et montants mensuels.
- Sept panneaux ECharts restent a migrer.

## Validation

- Tests cibles : PASS, 1/1 (`other-chart-html-migration.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : dix panneaux ECharts sur dix-sept utilisent des donnees reelles; la revue visuelle reste a faire.
