# MIG-184 - catégories réelles dans Apex Pie/Donut

## Correspondance source → cible

- Source Gull : `TEMPLATE/gull/html/src/charts.apexPieDonutCharts.html` et `TEMPLATE/gull/html/src/assets/js/apexPieDonutChart.script.js`.
- Le premier panneau Simple Pie contient cinq valeurs fictives `Team A` à `Team E`; le second Simple Donut a cinq nombres fictifs; le troisième Monochrome Pie est étiqueté `Number of leads` avec des jours de semaine.
- Cible : `/charts/apex-pie-donut`, `apps/web/app/(protected)/charts/apex-pie-donut/page.js` et `components/charts/ApexChartPage.jsx`.

## Migration de panneaux distincts

- Panneau 1 (index 0) : camembert accessible des factures owner-scoped par statut, conservant la correspondance MIG-148.
- Panneau 2 (index 1) : donut accessible des mêmes statuts, avec total central, conservant la correspondance MIG-154. Cette correction remédie à un écart d'implémentation constaté : avant MIG-184, le code ne rendait qu'un donut à l'index 1 malgré la déclaration des deux panneaux dans les rapports.
- Panneaux 3 à 5 (indices 2, 3 et 4) : répartition du catalogue réel par `Product.category`, filtrée par `ownerId` serveur. Ils préservent les variantes monochrome, donut dégradé et donut à motifs, avec légende et table accessible.
- Panneau 6 : le camembert avec images reste sans source fiable. `Product.photoPath` est nullable mais aucun service ni flux d'upload ne le lit ou ne le renseigne; les images Gull sont des exemples fixes, non des photos de ces produits. Aucun appel réseau d'image ni contenu de démonstration n'est ajouté.
- Aucun asset ni interaction Apex runtime n'est requis; le CSS conic-gradient conserve une répartition responsive avec légende défilante pour de nombreuses catégories.

## Validation

- `node --test apex-html-migration.test.mjs invoice-statuses.test.mjs product-category-pie.test.mjs` : PASS, 6/6.
- `npm.cmd test` : PASS, 205/205; `npm.cmd run lint` : PASS; `npm.cmd run build` : PASS, 116 routes.
- Revue visuelle aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente; vérification CUA du 2026-11-08, l'hôte navigateur est indisponible.

## Statut

PARTIAL : cinq panneaux sur six ont une source réelle owner-scoped; le panneau d'image et la revue visuelle restent ouverts.
