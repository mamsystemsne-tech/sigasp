# MIG-169 - secteur annuel des statuts dans Chart.js

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.chartsjs.html`, panneau Camembert.
- Cible : `/charts/chartjs`, `LegacyChartPage.jsx` et `InvoiceStatusPieChart.jsx`.
- Source metier : factures emises cette annee par le proprietaire authentifie.

## Lot

- Le graphique circulaire montre le nombre de factures par statut actuel.
- La legende et le tableau accessible exposent les nombres exacts; la source reste limitee au proprietaire.
- Le panneau Aire polaire Chart.js reste a migrer.

## Validation

- Tests cibles : PASS, 1/1 (`other-chart-html-migration.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : neuf panneaux Chart.js sur dix utilisent des donnees reelles; la revue visuelle reste a faire.
