# MIG-142 - ventes semestrielles dans le graphique Chart.js

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.chartsjs.html`, premier panneau des ventes sur six mois.
- Cible : `/charts/chartjs`, `apps/web/app/(protected)/charts/chartjs/page.js` et `LegacyChartPage.jsx`.
- Source metier : factures payees emises durant les six derniers mois civils du proprietaire authentifie.

## Lot

- Le premier panneau affiche une courbe mensuelle a six points; le reste de la galerie Chart.js garde ses etats sans serie tant qu'aucune source correspondante n'existe.
- Le service serveur filtre par `ownerId`, statut `paid` et dates UTC. Les montants sont agreges en centimes entiers.
- Une description et un tableau accessibles exposent le total, chaque mois et le nombre de factures. Les periodes futures, anciennes et non payees sont exclues.

## Validation

- Tests cibles : PASS, 3/3 (`six-month-invoice-sales.test.mjs`, `other-chart-html-migration.test.mjs`); suite complete : PASS, 194/194; lint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : le premier graphique utilise des factures reelles; neuf autres graphiques Chart.js et la revue visuelle restent a traiter.
