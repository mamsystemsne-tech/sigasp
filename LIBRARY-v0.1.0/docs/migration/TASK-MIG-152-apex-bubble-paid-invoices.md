# MIG-152 - bulles des factures payees dans Apex Bubble

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexBubbleCharts.html`, panneau Simple Bubble.
- Cible : `/charts/apex-bubble`, `ApexChartPage.jsx` et `PaidInvoiceBubbleChart.jsx`.
- Source metier : factures `paid` du proprietaire authentifie, emises pendant l annee UTC courante.

## Lot

- L axe horizontal represente la date d emission, l axe vertical le total USD paye par jour et le rayon du cercle le nombre de factures regroupees a cette date.
- Les montants sont additionnes en centimes entiers; aucune donnee de client n est selectionnee ou affichee.
- Le second panneau 3D reste sans donnees faute de trois variables correspondantes.

## Validation

- Tests cibles : PASS, 3/3 (`apex-html-migration.test.mjs`, `invoice-bubble-chart.test.mjs`). Suite complete, lint et build : en attente apres ce lot.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : un panneau sur deux utilise des factures reelles; la variante 3D et la revue visuelle restent a traiter.
