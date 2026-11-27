# MIG-168 - donut annuel des statuts dans Chart.js

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.chartsjs.html`, panneau Anneau.
- Cible : `/charts/chartjs`, `LegacyChartPage.jsx` et `InvoiceStatusPieChart.jsx`.
- Source metier : factures emises cette annee par le proprietaire authentifie.

## Lot

- L anneau montre la repartition annuelle des factures selon leur statut et affiche le total au centre.
- Legende et tableau accessible exposent les nombres reels par statut; la requete reste owner-scoped.
- Deux panneaux Chart.js restent a migrer.

## Validation

- Tests cibles : PASS, 4/4 (`other-chart-html-migration.test.mjs`, `invoice-statuses.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : huit panneaux Chart.js sur dix utilisent des donnees reelles; la revue visuelle reste a faire.
