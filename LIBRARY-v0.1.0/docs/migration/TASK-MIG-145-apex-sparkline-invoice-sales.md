# MIG-145 - mini-graphique de ventes Apex

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexSparklineCharts.html` et `TEMPLATE/gull/html/src/assets/js/apexSparklineChart.script.js`, premier Sparkline dont le libelle source est Sales.
- Cible : `/charts/apex-sparkline`, `apps/web/app/(protected)/charts/apex-sparkline/page.js` et `ApexChartPage.jsx`.
- Source metier : factures `paid` du proprietaire authentifie, regroupees en mois UTC pour l'annee courante.

## Lot

- Le premier panneau montre la tendance compacte des ventes facturees et payees; les dix autres panneaux restent vides, notamment ceux des depenses et profits qui n'ont pas de contrats de donnees.
- La donnee vient du service serveur partage, filtre par proprietaire. Une description et une table accessible exposent le total annuel et les valeurs mensuelles.

## Validation

- Tests cibles : PASS, 3/3 (`apex-html-migration.test.mjs`, `dashboard-v1-sales.test.mjs`); suite complete : PASS, 194/194; lint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : un mini-graphique sur onze utilise des factures reelles; les dix autres graphiques et la revue visuelle restent a traiter.
