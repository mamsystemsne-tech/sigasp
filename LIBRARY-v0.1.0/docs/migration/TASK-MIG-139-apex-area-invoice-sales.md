# MIG-139 — série de factures dans le graphique Apex en aires

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexAreaCharts.html`, premier panneau « Basic Area chart ».
- Cible : `/charts/apex-area`, `apps/web/app/(protected)/charts/apex-area/page.js` et `ApexChartPage.jsx`.
- Source métier : factures `paid` du propriétaire authentifié, regroupées par date d'émission.

## Lot

- Le premier panneau présente la série mensuelle réelle sous forme de graphique en aire; les autres panneaux restent des états vides faute de sources correspondantes.
- La courbe SVG réutilise une description accessible et la table écran-lecteur des 12 mois.

## Validation

- Tests ciblés : PASS, 6/6; suite complète : PASS, 190/190; lint : PASS; build de production : PASS, 116 routes.
- Revue visuelle authentifiée aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : un graphique sur six utilise les données réelles; les cinq autres séries et la revue visuelle restent en attente.
