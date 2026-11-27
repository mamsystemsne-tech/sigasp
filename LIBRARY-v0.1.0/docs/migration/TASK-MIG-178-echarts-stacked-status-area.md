# MIG-178 - aire empilee des statuts ECharts

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.echarts.html`, panneau Aire empilee.
- Cible : `/charts/echarts`, `LegacyChartPage.jsx` et `InvoiceStatusStackedAreaChart.jsx`.
- Source metier : factures de l annee par proprietaire authentifie.

## Lot

- Les volumes mensuels des quatre statuts connus sont empiles pour montrer leur evolution annuelle.
- Le tableau accessible indique les nombres exacts par statut et mois; la requete est limitee au proprietaire.
- Quatre panneaux ECharts restent a migrer faute de contrat geographique, interaction de zoom/pointeur ou relation de sous-groupes adaptee.

## Validation

- Tests cibles : PASS, 4/4 (`other-chart-html-migration.test.mjs`, `invoice-statuses.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : treize panneaux ECharts sur dix-sept utilisent des donnees reelles; la revue visuelle reste a faire.
