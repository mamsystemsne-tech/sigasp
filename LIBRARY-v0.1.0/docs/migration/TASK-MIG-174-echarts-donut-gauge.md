# MIG-174 - donut et jauge ECharts

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.echarts.html`, panneaux Anneau simple et Jauge.
- Cible : `/charts/echarts`, `LegacyChartPage.jsx`, `InvoiceStatusPieChart.jsx` et `InvoicePaidShareRadialChart.jsx`.
- Source metier : factures emises cette annee par le proprietaire authentifie.

## Lot

- L anneau presente les nombres annuels par statut; la jauge indique la part payee selon le statut actuel.
- Les deux composants sont alimentes par la requete owner-scoped et fournissent un tableau accessible.
- Neuf panneaux ECharts restent a migrer.

## Validation

- Tests cibles : PASS, 4/4 (`other-chart-html-migration.test.mjs`, `invoice-statuses.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : huit panneaux ECharts sur dix-sept utilisent des donnees reelles; la revue visuelle reste a faire.
