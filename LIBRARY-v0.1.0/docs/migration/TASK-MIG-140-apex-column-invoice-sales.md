# MIG-140 — factures mensuelles dans le graphique Apex en colonnes

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexColumnCharts.html`, panneau de colonnes simples.
- Cible : `/charts/apex-column`, `apps/web/app/(protected)/charts/apex-column/page.js` et `ApexChartPage.jsx`.
- Source métier : factures `paid` du propriétaire authentifié, regroupées par date d'émission.

## Lot

- Le premier panneau utilise une représentation en colonnes de la série mensuelle des factures réelles.
- Le tableau accessible expose le même montant et le même nombre de factures par mois; les autres séries restent vides.

## Validation

- Tests cibl?s `apex-html-migration.test.mjs` et `invoice-sales-line-chart.test.mjs` : PASS, 3/3; suite compl?te : PASS, 192/192; lint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifi?e aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : une série sur cinq est reliée aux données; les autres séries et la revue visuelle restent en attente.
