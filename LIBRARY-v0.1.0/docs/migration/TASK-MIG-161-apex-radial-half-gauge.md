# MIG-161 - demi-jauge radiale graduee

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexRadialBarCharts.html`, panneau Semi Circle Gauge.
- Cible : `/charts/apex-radial-bar`, `ApexChartPage.jsx` et `InvoicePaidShareRadialChart.jsx`.
- Source metier : part actuelle des factures payees du proprietaire authentifie.

## Lot

- Le septieme panneau represente le pourcentage de factures payees sur une demi-jauge avec onze traits de graduation.
- Le texte et tableau accessible conservent les donnees owner-scoped communes aux autres variantes.
- Le panneau radial Gull avec image reste sans illustration metier disponible.

## Validation

- Tests cibles : PASS, 4/4; suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : six panneaux sur sept utilisent des factures reelles; le panneau avec image et la revue visuelle restent a faire.
