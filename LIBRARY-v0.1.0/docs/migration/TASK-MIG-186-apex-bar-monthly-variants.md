# MIG-186 - variantes mensuelles du graphique Apex Bar

## Correspondance source -> cible

- Source : `TEMPLATE/gull/html/src/charts.apexBarCharts.html`, six panneaux Apex Bar.
- Cible : `/charts/apex-bar`, `ApexChartPage.jsx` et `InvoiceStatusStackedColumnChart.jsx`.
- Source metier : factures de l'utilisateur authentifie, agregees par mois UTC et statut.

## Lot

- Panneau 0 : total mensuel simple.
- Panneau 1 : series de statuts groupees par mois.
- Panneau 2 : series empilees par mois.
- Panneau 4 : totaux avec libelles numeriques.
- Panneau 5 : series empilees avec motifs.
- Chaque variante est accompagnee d'une table accessible et garde l'etat vide sans donnees fictives.
- Panneau 3 (valeurs negatives) demeure vide : LIBRARY ne possede pas de contrat de donnees de population/credit; inventer des valeurs ou convertir silencieusement les factures en negatives serait trompeur.
- Une revue navigateur reste necessaire avant de revendiquer la parite visuelle.

## Validation

- `node --test apex-html-migration.test.mjs invoice-statuses.test.mjs charts-migration.test.mjs` : PASS, 8/8.
- `npm.cmd test` : PASS, 208/208.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- Revue visuelle responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente, hote navigateur indisponible.

## Statut

PARTIAL : cinq variantes sur six ont une source owner-scoped; le panneau de valeurs negatives et la revue visuelle restent ouverts.
