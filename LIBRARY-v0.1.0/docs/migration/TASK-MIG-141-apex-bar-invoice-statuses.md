# MIG-141 — statuts de factures dans le graphique Apex en barres

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexBarCharts.html`, premier graphique en barres.
- Cible : `/charts/apex-bar`, `apps/web/app/(protected)/charts/apex-bar/page.js` et `ApexChartPage.jsx`.
- Source métier : factures de l'utilisateur connecté, agrégées par mois d'émission et statut.

## Lot

- Le premier panneau utilise une colonne empilée par mois, distinguant `paid`, `pending`, `draft` et `void`.
- La requête serveur est limitée à `ownerId` et à l'année en cours. La série est lisible par un libellé et un tableau accessible.
- Les cinq autres variantes demeurent vides; aucune valeur de démonstration Gull n'est publiée.

## Validation

- Tests cibl?s `apex-html-migration.test.mjs`, `invoice-statuses.test.mjs` et `invoice-sales-line-chart.test.mjs` : PASS, 5/5; suite compl?te : PASS, 192/192; lint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifi?e aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : une des six variantes est reliée aux factures; les autres variantes et la revue visuelle restent à traiter.
