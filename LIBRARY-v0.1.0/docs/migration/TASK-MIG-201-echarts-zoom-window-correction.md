# MIG-201 - fenetre de zoom ECharts à six mois exacts

## Correspondance source -> cible

- Source Gull : `TEMPLATE/gull/html/src/charts.echarts.html`, panneau `Barres avec zoom`.
- Cible : `/charts/echarts`, `LegacyChartPage.jsx` et `InvoiceSalesZoomChart.jsx`.

## Correction

- L'option `6 derniers mois` utilise désormais l'agrégat UTC glissant des six mois, y compris à cheval sur deux années.
- L'option `Année en cours` s'arrête au mois UTC actuel et n'affiche plus de mois futurs remplis de zéros.
- Les deux plages conservent la sélection clavier, l'annonce de plage et le tableau accessible; les valeurs restent limitées au propriétaire connecté.

## Vérifications

- Tests ciblés : PASS, 6/6. Suite complète : PASS, 224/224. ESLint : PASS. Build production : PASS, 116 routes, bundle autonome préparé.
- La matrice JSON et `git diff --check` passent.
- Statut PARTIAL : revue visuelle authentifiée aux six largeurs requises toujours en attente.
