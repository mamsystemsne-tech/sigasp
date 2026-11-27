# MIG-153 - nuage chronologique des factures payees dans Apex Scatter

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexScatterCharts.html`, panneau Datetime Scatter.
- Cible : `/charts/apex-scatter`, `apps/web/app/(protected)/charts/apex-scatter/page.js` et `PaidInvoiceScatterChart.jsx`.
- Source metier : factures payees du proprietaire authentifie, emises pendant l annee UTC courante.

## Lot

- Chaque point represente une facture; l axe horizontal est sa date UTC d emission et l axe vertical son montant en USD.
- Les points sont tries par date puis identifiant, les montants restent exacts en centimes jusqu au rendu et la requete ne selectionne pas de donnees client.
- Le premier panneau et les autres options de serie restent a migrer faute de contrat de donnees adapte.

## Validation

- Tests cibles : PASS, 3/3 (`apex-html-migration.test.mjs`, `invoice-scatter-chart.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : un panneau de la page est alimente par des factures reelles; les autres panneaux et la revue visuelle restent a traiter.
