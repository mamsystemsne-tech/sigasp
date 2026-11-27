# MIG-156 - radar multi-series par trimestre

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexRadarCharts.html`, panneau Radar - Multiple Series.
- Cible : `/charts/apex-radar`, `page.js` et `InvoiceQuarterlyStatusRadarChart.jsx`.
- Source metier : factures de l annee emises par le proprietaire authentifie.

## Lot

- Quatre axes representent les trimestres; quatre series superposees montrent les nombres de factures par statut.
- Le tableau expose les comptes reels par statut et trimestre. La requete reste owner-scoped et n expose aucune donnee client.
- Le panneau Radar with Polygon-fill est connecte aux montants trimestriels payes par MIG-158.

## Validation

- Tests cibles : PASS, 4/4 (`invoice-statuses.test.mjs`, `apex-html-migration.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

Les trois panneaux utilisent maintenant des factures reelles. MIG-206 valide la structure et le comportement responsive; comparaison visuelle pixel par pixel encore requise.
