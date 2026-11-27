# MIG-192 - Scatter des volumes et montants mensuels

## Correspondance source -> cible

- Source : `TEMPLATE/gull/html/src/charts.apexScatterCharts.html` et `TEMPLATE/gull/html/src/assets/js/apexScatterChart.script.js`, panneaux Simple Scatter et Scatter Datetime.
- Les nuages et series d'equipes du template sont des donnees de demonstration.
- Cible : `/charts/apex-scatter`, `ApexChartPage.jsx` et `PaidInvoiceScatterChart.jsx`.
- Sources metier owner-scoped partageant le meme instant : factures payees individuelles datees et ventes/counts payes par mois UTC.

## Lot

- Panneau 0 : un point par mois, positionne par le nombre de factures payees (axe X) et le montant paye total (axe Y).
- Panneau 1 : un point par facture payee, date d'emission en X et montant en Y.
- Les deux variantes conservent les montants observes et ajoutent une table accessible pour les donnees representees.
- Aucun nom client n'est expose et aucune serie d'equipe fictive n'est conservee.

## Validation

- `node --test invoice-scatter-chart.test.mjs apex-html-migration.test.mjs invoice-statuses.test.mjs charts-migration.test.mjs` : PASS, 11/11.
- `npm.cmd test` : PASS, 209/209.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- Revue visuelle responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente, hote navigateur indisponible.

## Statut

PARTIAL : les deux panneaux ont maintenant des donnees reelles; la revue visuelle reste ouverte.
