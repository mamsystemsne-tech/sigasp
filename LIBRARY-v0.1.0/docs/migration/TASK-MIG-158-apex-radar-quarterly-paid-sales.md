# MIG-158 - ventes trimestrielles dans Apex Radar

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexRadarCharts.html`, panneau Radar with Polygon-fill.
- Cible : `/charts/apex-radar`, `page.js` et `QuarterlyInvoiceSalesRadarChart.jsx`.
- Source metier : factures payees de l annee du proprietaire authentifie.

## Lot

- Les quatre axes representent les trimestres et le polygone rempli represente les montants USD factures et payes.
- Un tableau affiche les totaux exacts par trimestre. Les calculs graphiques mettent les centimes a l echelle sans arrondir les montants sous-jacents.
- La requete reutilise le resume owner-scoped des factures payees et ne selectionne aucune donnee client.

## Validation

- Tests cibles : PASS, 4/4 (`invoice-statuses.test.mjs`, `apex-html-migration.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

Les trois panneaux utilisent des donnees reelles. Voir MIG-206 pour la validation des cinq editions source, des tableaux accessibles et des six largeurs; comparaison pixel par pixel Gull-vers-cible encore requise.
