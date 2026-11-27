# MIG-162 - nombre et montants dans Chart.js

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.chartsjs.html`, panneau Ventes et revenus sur six mois.
- Cible : `/charts/chartjs`, `LegacyChartPage.jsx` et `InvoiceSalesCountRevenueChart.jsx`.
- Source metier : factures payees du proprietaire authentifie, sur les six derniers mois calendaires UTC.

## Lot

- Des barres affichent le nombre de factures payees et une ligne le montant USD correspondant par mois.
- Les calculs utilisent les compteurs et centimes entiers existants; le tableau masque pour lecteurs d ecran donne les deux valeurs par mois.
- Les huit autres panneaux Chart.js restent a traiter.

## Validation

- Tests cibles : PASS, 3/3 (`other-chart-html-migration.test.mjs`, `six-month-invoice-sales.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : deux panneaux Chart.js sur dix utilisent maintenant des donnees reelles; la revue visuelle reste a faire.
