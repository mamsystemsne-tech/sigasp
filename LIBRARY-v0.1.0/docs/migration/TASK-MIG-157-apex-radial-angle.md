# MIG-157 - jauge radiale a angle personnalise

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexRadialBarCharts.html`, panneau Custom Angle Circle.
- Cible : `/charts/apex-radial-bar`, `ApexChartPage.jsx` et `InvoicePaidShareRadialChart.jsx`.
- Source metier : statut actuel des factures emises cette annee par le proprietaire authentifie.

## Lot

- Le troisieme panneau affiche la part payee comme un arc de 270 degres.
- La valeur, l alternative accessible et le tableau conservent la meme mesure owner-scoped que la jauge circulaire.
- Les autres variantes radiales restent a migrer.

## Validation

- Tests cibles : PASS, 4/4 (`invoice-statuses.test.mjs`, `apex-html-migration.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : trois panneaux sur sept utilisent maintenant des factures reelles; la revue visuelle reste a faire.
