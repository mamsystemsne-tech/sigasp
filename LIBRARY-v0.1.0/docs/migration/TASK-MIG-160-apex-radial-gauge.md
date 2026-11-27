# MIG-160 - jauge angulaire radiale des factures payees

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexRadialBarCharts.html`, panneau Gauge.
- Cible : `/charts/apex-radial-bar`, `ApexChartPage.jsx` et `InvoicePaidShareRadialChart.jsx`.
- Source metier : part actuelle des factures payees du proprietaire authentifie.

## Lot

- Le sixieme panneau utilise une jauge SVG semi-circulaire pour afficher le pourcentage des factures annuelles actuellement payees.
- Les labels et donnees accessibles utilisent la meme mesure owner-scoped que les autres variantes radiales.

## Validation

- Tests cibles : PASS, 4/4; suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : cinq panneaux radiaux sur sept utilisent maintenant des factures reelles; le panneau image, la demi-jauge et la revue visuelle restent a faire.
