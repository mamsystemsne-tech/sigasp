# MIG-173 - variante combinee des barres multiples ECharts

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.echarts.html`, deuxieme panneau Barres multiples.
- Cible : `/charts/echarts`, `LegacyChartPage.jsx` et `InvoiceStatusCountPaidSalesChart.jsx`.
- Sources metier : factures owner-scoped emises cette annee et factures payees du proprietaire.

## Lot

- Les colonnes indiquent le nombre de factures emises; la courbe trace le montant paye mensuel.
- Les series sont accessibles dans le tableau du composant, sans information client.
- Onze panneaux ECharts restent a migrer.

## Validation

- Tests cibles : PASS, 1/1 (`other-chart-html-migration.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : six panneaux ECharts sur dix-sept utilisent des donnees reelles; la revue visuelle reste a faire.
