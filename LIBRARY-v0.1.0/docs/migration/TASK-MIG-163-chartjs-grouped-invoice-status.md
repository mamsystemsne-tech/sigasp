# MIG-163 - barres regroupees de statuts dans Chart.js

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.chartsjs.html`, panneau Barres multiples.
- Cible : `/charts/chartjs`, `LegacyChartPage.jsx` et `InvoiceStatusStackedColumnChart.jsx`.
- Source metier : factures de l annee du proprietaire authentifie.

## Lot

- Le graphique regroupe quatre barres de statuts par mois au lieu de les empiler.
- Le tableau accessible existant expose les nombres exacts par mois et statut; la requete reste limitee au proprietaire connecte.
- Sept panneaux Chart.js restent a traiter.

## Validation

- Tests cibles : PASS, 4/4 (`other-chart-html-migration.test.mjs`, `invoice-statuses.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : trois panneaux Chart.js sur dix utilisent maintenant des factures reelles; la revue visuelle reste a faire.
