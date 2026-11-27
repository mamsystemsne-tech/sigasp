# MIG-154 - donut des statuts de facture dans Apex Pie/Donut

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexPieDonutCharts.html`, panneau Donut.
- Cible : `/charts/apex-pie-donut`, `ApexChartPage.jsx` et `InvoiceStatusPieChart.jsx`.
- Source metier : factures emises cette annee par le proprietaire authentifie.

## Lot

- Le panneau Donut affiche la repartition annuelle par statut avec un total au centre.
- La requete et le tableau accessible sont partages avec le panneau Pie deja migre; aucune donnee de demonstration n est ajoutee.
- Les quatre autres variantes du fichier source restent a migrer.

## Validation

- Tests cibles : PASS, 4/4 (`invoice-statuses.test.mjs`, `apex-html-migration.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : deux panneaux sur six sont relies a des donnees reelles; la revue visuelle reste a faire.
