# MIG-151 - repartition reelle des factures dans Apex Radar

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexRadarCharts.html`, premier panneau Basic Radar Chart.
- Cible : `/charts/apex-radar`, `apps/web/app/(protected)/charts/apex-radar/page.js` et `InvoiceStatusRadarChart.jsx`.
- Source metier : factures de l utilisateur connecte, agreges par statut pour l annee UTC en cours.

## Lot

- Un radar a quatre axes compare les comptes `paid`, `pending`, `draft` et `void`; la table fournit les comptes exacts en alternative au dessin.
- Le service serveur reutilise la requete limitee au proprietaire de session. Depuis MIG-156 et MIG-158, les deux autres panneaux sont eux aussi connectes aux donnees reelles; seul le bouton Gull Update aleatoire est omis.

## Validation

- Tests cibles : PASS, 4/4 (`apex-html-migration.test.mjs`, `invoice-statuses.test.mjs`); suite complete : PASS, 197/197; lint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

Les trois panneaux utilisent des donnees reelles. MIG-206 valide les cinq editions Gull, les six largeurs et les tableaux accessibles; comparaison pixel par pixel encore requise.
