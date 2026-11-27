# MIG-148 - factures par statut dans le graphique Apex Pie/Donut

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexPieDonutCharts.html`, graphique Simple Pie.
- Cible : `/charts/apex-pie-donut`, `apps/web/app/(protected)/charts/apex-pie-donut/page.js` et `ApexChartPage.jsx`.
- Source metier : factures de l annee UTC courante appartenant au proprietaire authentifie, de statuts `paid`, `pending`, `draft` et `void`.

## Lot

- Le premier des six panneaux affiche le nombre annuel de factures par statut dans un diagramme circulaire accessible; la description et le tableau annoncent les memes totaux.
- La requete utilise `ownerId` depuis la session serveur. Les cinq autres panneaux restent vides; aucune donnee Gull de demo n est presentee comme reelle.

## Validation

- Tests cibles : PASS, 3/3 (`apex-html-migration.test.mjs`, `invoice-statuses.test.mjs`); suite complete : PASS, 196/196; lint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : un graphique sur six utilise les factures reelles; les autres panneaux et la revue visuelle restent ouverts.
