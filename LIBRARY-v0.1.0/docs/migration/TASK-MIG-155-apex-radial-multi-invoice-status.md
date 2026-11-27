# MIG-155 - parts multi-radiales des statuts de facture

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexRadialBarCharts.html`, variante Multi Radial Bar.
- Cible : `/charts/apex-radial-bar`, `ApexChartPage.jsx` et `InvoiceStatusMultiRadialChart.jsx`.
- Source metier : factures emises cette annee par le proprietaire authentifie.

## Lot

- Quatre jauges indiquent les parts de factures payees, en attente, brouillons et annulees parmi le total annuel.
- Les nombres et parts exacts figurent aussi dans un tableau visible; le total et les etiquettes sont inclus dans l alternative accessible du graphique.
- Les autres panneaux radiaux restent a migrer.

## Validation

- Tests cibles : PASS, 4/4 (`invoice-statuses.test.mjs`, `apex-html-migration.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : deux panneaux sur sept utilisent maintenant des factures reelles; la revue visuelle reste a faire.
