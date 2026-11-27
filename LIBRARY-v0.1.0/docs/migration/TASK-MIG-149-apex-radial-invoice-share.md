# MIG-149 - part des factures payees dans le radial bar Apex

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexRadialBarCharts.html`, premier radial bar.
- Cible : `/charts/apex-radial-bar`, `apps/web/app/(protected)/charts/apex-radial-bar/page.js` et `ApexChartPage.jsx`.
- Source metier : statuts owner-scoped des factures emises pendant l annee UTC courante.

## Lot

- Le premier panneau montre la part de factures dont le statut actuel est `paid`, parmi toutes les factures reconnues de l annee.
- Le texte precise qu il s agit du statut courant; le schema ne contient pas de date de reglement.
- Le calcul expose nombre paye, total et pourcentage. Un role image avec description et tableau accessible fournit l alternative non visuelle. Les six autres panneaux restent vides.

## Validation

- Tests cibles : PASS, 4/4 (`apex-html-migration.test.mjs`, `invoice-statuses.test.mjs`); suite complete : PASS, 197/197; lint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : un radial sur sept utilise des statuts de factures reelles; les six autres et la revue visuelle restent ouverts.
