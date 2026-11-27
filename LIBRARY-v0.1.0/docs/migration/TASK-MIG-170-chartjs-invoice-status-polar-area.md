# MIG-170 - aire polaire annuelle des statuts dans Chart.js

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.chartsjs.html`, panneau Aire polaire.
- Cible : `/charts/chartjs`, `LegacyChartPage.jsx` et `InvoiceStatusPolarAreaChart.jsx`.
- Source metier : factures emises cette annee par le proprietaire authentifie.

## Lot

- Quatre secteurs de meme angle representent les statuts; leur rayon varie avec le nombre annuel de factures de chaque statut.
- Les nombres et rayons relatifs sont exposes dans un tableau visible; la requete est limitee au proprietaire.

## Validation

- Tests cibles : PASS, 4/4 (`other-chart-html-migration.test.mjs`, `invoice-statuses.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : les dix panneaux Chart.js utilisent des donnees reelles; la revue visuelle reste a faire.
