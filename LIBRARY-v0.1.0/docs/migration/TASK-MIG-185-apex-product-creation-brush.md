# MIG-185 - sélection Brush sur la tendance produit Apex line

## Correspondance source → cible

- Source : `TEMPLATE/gull/html/src/charts.apexLineCharts.html`, panneau `Brush Line chart`, et `TEMPLATE/gull/html/src/assets/js/apexChart.script.js` (`chart-line2` et `brushLine-chart`).
- La source dessine un aperçu et une courbe liée, mais génère ses dates/nombres avec une fonction aléatoire.
- Cible : `/charts/apex-line`, panneau 7 (index 6), `apps/web/components/charts/ProductCreationBrushChart.jsx`.
- Source métier : nombre mensuel de produits créés du propriétaire connecté, calculé dans MIG-183 via `Product.createdAt` UTC.

## Interaction adaptée

- Deux curseurs natifs choisissent le premier et le dernier mois inclus; leurs valeurs sont annoncées, conservées dans l'ordre et réglables au clavier.
- Le mini-graphe montre la sélection active; le grand graphe, son libellé et la table sont filtrés sur la même plage.
- Une région `aria-live` annonce la période. L'état vide ne fabrique pas de points.
- Écart : l'aperçu de Gull proposait un glisser direct sur le graphe; LIBRARY fournit les mêmes bornes par contrôles de plage accessibles au clavier. Le glisser par pointeur n'est pas reproduit.

## Validation

- `node --test charts-migration.test.mjs product-creation-brush.test.mjs` : PASS, 5/5.
- `npm.cmd test` : PASS, 207/207; `npm.cmd run lint` : PASS; `npm.cmd run build` : PASS, 116 routes.
- Revue visuelle aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente; l'hôte navigateur CUA demeure indisponible.

## Statut

PARTIAL : la plage, l'aperçu et le graphe sont pilotés par des données réelles; le glisser direct et la revue visuelle restent ouverts.
