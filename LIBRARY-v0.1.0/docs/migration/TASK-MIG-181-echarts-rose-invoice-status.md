# MIG-181 - secteurs radiaux des statuts ECharts

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.echarts.html`, panneau Stacked Pie Chart (`roseType: radius`).
- Cible : `/charts/echarts`, `LegacyChartPage.jsx` et `InvoiceStatusPolarAreaChart.jsx`.
- Source metier : factures annuelles par proprietaire authentifie.

## Lot

- Les quatre secteurs ont le meme angle; leur rayon suit le nombre de factures payees, en attente, brouillons et annulees.
- Le tableau accessible indique les comptes et rayons relatifs; la requete reste owner-scoped.

## Validation

- Tests cibles : PASS, 4/4 (`other-chart-html-migration.test.mjs`, `invoice-statuses.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : seize panneaux ECharts sur dix-sept utilisent des donnees reelles; le panneau Sales by Country n a pas de pays dans le modele et la revue visuelle reste en attente.
