# MIG-159 - jauge radiale avec degrade

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexRadialBarCharts.html`, panneau Gradient Radial Bar.
- Cible : `/charts/apex-radial-bar`, `ApexChartPage.jsx` et `InvoicePaidShareRadialChart.jsx`.
- Source metier : part actuelle des factures payees du proprietaire authentifie.

## Lot

- Le quatrieme panneau reprend la mesure deja exposee par la jauge simple avec un trait SVG en degrade violet-cyan.
- Le total, le pourcentage et le tableau accessible restent identiques et viennent de la requete owner-scoped.

## Validation

- Tests cibles : PASS, 4/4; suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : quatre panneaux radiaux sur sept utilisent maintenant des factures reelles.
