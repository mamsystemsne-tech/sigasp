# MIG-167 - radar trimestriel dans Chart.js

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.chartsjs.html`, panneau Radar.
- Cible : `/charts/chartjs`, `LegacyChartPage.jsx` et `InvoiceQuarterlyStatusRadarChart.jsx`.
- Source metier : factures de l annee du proprietaire authentifie.

## Lot

- Quatre axes representent les trimestres et quatre series les statuts actuels des factures.
- Les donnees viennent de la requete owner-scoped et le tableau expose les comptes exacts par trimestre et statut.
- Trois panneaux Chart.js restent a migrer.

## Validation

- Tests cibles : PASS, 4/4 (`other-chart-html-migration.test.mjs`, `invoice-statuses.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : sept panneaux Chart.js sur dix utilisent des donnees reelles; la revue visuelle reste a faire.
