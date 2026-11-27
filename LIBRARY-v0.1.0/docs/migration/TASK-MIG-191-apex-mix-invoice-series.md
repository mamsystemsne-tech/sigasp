# MIG-191 - panneaux combines Apex Mix sur les factures

## Correspondance source -> cible

- Source : `TEMPLATE/gull/html/src/charts.apexMixCharts.html` et `TEMPLATE/gull/html/src/assets/js/apexMixChart.script.js`, quatre panneaux mixtes.
- Les series d'origine (trafic, reseaux sociaux et cours boursiers) sont des valeurs de demonstration.
- Cible : `/charts/apex-mix`, `ApexChartPage.jsx` et `InvoiceMixChart.jsx`.
- Sources reelles : montant et nombre de factures `paid` par mois UTC, plus volumes des quatre statuts de facture; les requetes sont owner-scoped et partagent le meme instant d'agregation.

## Lot

- Panneau 0 : colonnes du nombre de factures payees avec ligne des montants payes.
- Panneau 1 : colonnes groupees des factures payees/autres statuts et ligne des montants, avec echelles separees.
- Panneau 2 : aire du volume total et ligne des montants payes.
- Panneau 3 : aire du volume total, colonnes payees et ligne des montants payes.
- Une table accessible donne les series numeriques de chaque mois; aucune serie fictive Gull n'est conservee.

## Validation

- `node --test apex-html-migration.test.mjs invoice-statuses.test.mjs charts-migration.test.mjs` : PASS, 8/8.
- `npm.cmd test` : PASS, 208/208.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- Revue visuelle responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente, hote navigateur indisponible.

## Statut

PARTIAL : les quatre panneaux utilisent des donnees reelles; la revue visuelle reste ouverte.
