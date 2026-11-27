# MIG-183 - tendance mensuelle des créations produit dans ApexCharts

## Correspondance source → cible

- Source : `TEMPLATE/gull/html/src/charts.apexLineCharts.html`, panneau `Basic line chart (Product Trends by Month)` et `TEMPLATE/gull/html/src/assets/js/apexChart.script.js`.
- La série historique contient `Desktops` avec des valeurs codées en dur; elle ne représente pas un historique de catalogue réel.
- Cible : `/charts/apex-line`, second panneau, `apps/web/app/(protected)/charts/apex-line/page.js` et `components/charts/ProductCreationTrendChart.jsx`.
- Donnée cible : `Product.createdAt` dans le catalogue du propriétaire authentifié; aucune donnée Gull de démonstration n'est conservée.

## Comportement

- Le serveur récupère les produits du propriétaire depuis le début de l'année UTC jusqu'à l'instant courant et regroupe leurs dates de création par mois.
- Le SVG donne un libellé accessible, une table pour les lecteurs d'écran et un état vide quand aucun produit n'a été créé cette année.
- MIG-185 later migrated the Brush panel using the same history; the five remaining line series still have no supported business source.

## Validation

- `node --test charts-migration.test.mjs invoice-sales-line-chart.test.mjs product-creation-trend.test.mjs` : PASS, 7/7.
- `npm.cmd test` : PASS, 207/207; `npm.cmd run lint` : PASS; `npm.cmd run build` : PASS, 116 routes.
- `route-matrix.json` parse et les comptes de statut concordent : 68 lignes hors validation-pending, 36 `ui-structure-migrated-validation-pending`.
- Revue visuelle à 360, 390, 768, 1024, 1440 et 1920 px : en attente; vérification CUA du 2026-11-08, l'hôte navigateur est indisponible.

## Statut

PARTIAL: after MIG-185, three of eight panels use owner-scoped data; five series and visual review remain open.
