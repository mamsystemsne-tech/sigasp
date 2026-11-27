# MIG-164 - barres annuelles des factures payees dans Chart.js

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.chartsjs.html`, panneau Barres simples.
- Cible : `/charts/chartjs`, `LegacyChartPage.jsx` et `InvoiceSalesLineChart.jsx`.
- Source metier : factures payees de l annee du proprietaire authentifie.

## Lot

- Le panneau affiche le montant mensuel des factures payees sous forme de colonnes.
- Le resume de ventes annuel owner-scoped fournit montants et nombres mensuels sans identifiants client.
- Six panneaux Chart.js restent a migrer.

## Validation

- Tests cibles : PASS, 1/1 (`other-chart-html-migration.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : quatre panneaux Chart.js sur dix utilisent des donnees reelles; la revue visuelle reste a faire.
