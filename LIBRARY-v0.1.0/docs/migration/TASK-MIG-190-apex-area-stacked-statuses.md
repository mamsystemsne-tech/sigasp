# MIG-190 - aires empilees des statuts de facture Apex Area

## Correspondance source -> cible

- Source : `TEMPLATE/gull/html/src/charts.apexAreaCharts.html`, panneau `Stacked Area Chart`.
- Cible : `/charts/apex-area`, panneau d'index 4, `ApexChartPage.jsx` et `InvoiceStatusStackedAreaChart.jsx`.
- Source metier : statuts mensuels des factures appartenant a l'utilisateur authentifie, agreges en UTC.

## Lot

- L'aire empile `paid`, `pending`, `draft` et `void` dans une seule echelle de nombres mensuels.
- Une legende, des mois UTC et une table accessible exposent la meme serie; aucune donnee de demonstration n'est ajoutee.
- Les valeurs negatives et les trous de telemetrie restent non migres faute de modele adapte.

## Validation

- `node --test other-chart-html-migration.test.mjs apex-html-migration.test.mjs invoice-statuses.test.mjs` : PASS, 6/6.
- `npm.cmd test` : PASS, 208/208.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- Revue visuelle responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente, hote navigateur indisponible.

## Statut

PARTIAL : quatre panneaux sur six de la page Area utilisent des donnees reelles; deux variantes et la revue visuelle restent ouvertes.
