# MIG-179 - zoom accessible des ventes ECharts

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.echarts.html`, panneau Barres avec zoom.
- Cible : `/charts/echarts`, `LegacyChartPage.jsx` et `InvoiceSalesZoomChart.jsx`.
- Source metier : factures payees de l annee du proprietaire authentifie.

## Lot

- Deux commandes clavier selectionnent les six derniers mois ou l annee en cours.
- L etat selectionne est reflechi avec `aria-pressed` et annonce par une region live; le tableau accessible est mis a jour avec la periode.
- Les donnees du graphique sont owner-scoped; trois panneaux ECharts restent a migrer faute de contrats geographiques, hierarchy de sous-groupes ou interactions adaptees.

## Validation

- Tests cibles : PASS, 1/1 (`other-chart-html-migration.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : quatorze panneaux ECharts sur dix-sept utilisent des donnees reelles; la revue visuelle reste a faire.
