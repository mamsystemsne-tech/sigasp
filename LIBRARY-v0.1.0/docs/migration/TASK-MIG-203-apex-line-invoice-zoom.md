# MIG-203 - série temporelle zoomable ApexCharts

## Correspondance source -> cible

- Source Gull : `TEMPLATE/gull/html/src/charts.apexLineCharts.html`, troisième panneau `Zoomable timeseries chart · Stock Price Movement`.
- Cible : `/charts/apex-line`, panneau 3 `Paid invoice zoom · Gull zoomable time-series adaptation`.

## Comportement et données

- Les commandes de période Gull sont conservées sous forme accessible : six derniers mois UTC glissants ou année en cours.
- Les montants sont ceux des factures payées du propriétaire authentifié; l'exemple de cours boursier et ses valeurs ne sont pas repris.
- Le panneau partage le composant accessible corrigé dans MIG-201, avec table des valeurs et exclusions des mois futurs.

## Vérifications

- Tests ciblés : PASS, 9/9. Suite complète : PASS, 225/225. ESLint : PASS. Build production : PASS, 116 routes; bundle autonome et assets préparés.
- La matrice JSON et `git diff --check` passent.
- Statut PARTIAL : quatre panneaux sur huit utilisent une source réelle; la revue visuelle authentifiée reste à faire.
