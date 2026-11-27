# MIG-180 - pointeur sur aire empilee ECharts

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.echarts.html`, panneau Aire empilee avec pointeur.
- Cible : `/charts/echarts`, `LegacyChartPage.jsx` et `InvoiceStatusStackedAreaChart.jsx`.
- Source metier : factures de l annee par proprietaire authentifie.

## Lot

- Le pointeur sur le graphique met en evidence le mois correspondant et annonce les nombres par statut.
- Un select clavier offre la meme selection, et une region live annonce les nombres du mois choisi.
- La serie et son tableau restent owner-scoped; les donnees ne dependent pas d exemples.

## Validation

- Tests cibles : PASS, 4/4 (`other-chart-html-migration.test.mjs`, `invoice-statuses.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : quinze panneaux ECharts sur dix-sept utilisent des donnees reelles; les deux sans contrat adapte et la revue visuelle restent en attente.
