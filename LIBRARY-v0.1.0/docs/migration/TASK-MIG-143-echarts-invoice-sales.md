# MIG-143 - ventes annuelles dans le graphique ECharts

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.echarts.html`, panneau des ventes de l'annee.
- Cible : `/charts/echarts`, `apps/web/app/(protected)/charts/echarts/page.js` et `LegacyChartPage.jsx`.
- Source metier : factures `paid` du proprietaire authentifie, regroupees selon la date d'emission UTC.

## Lot

- Le premier des 17 graphiques utilise les montants mensuels reels sous forme de colonnes; les 16 autres gardent un etat sans serie.
- Le service serveur applique `ownerId` et calcule les montants en centimes. La description et le tableau accessible presentent les memes donnees.

## Validation

- Tests cibles : PASS, 3/3 (`other-chart-html-migration.test.mjs`, `dashboard-v1-sales.test.mjs`); suite complete : PASS, 194/194; lint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : un graphique sur 17 est lie aux donnees reelles; les autres panneaux et la revue visuelle restent a completer.
