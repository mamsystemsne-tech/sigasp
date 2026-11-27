# MIG-134 — données réelles de ventes pour Dashboard V2

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/dashboard.v2.html` et variantes `layout1/dashboard2.html`, `layout2/dashboard2.html`, `layout4/dashboard2.html`.
- Cible : `/dashboard/v2`, `apps/web/app/(protected)/dashboard/v2/page.js`.
- Contrat utilisé : factures LIBRARY `Invoice` (`ownerId`, `amount`, `issuedOn`, `status`).

## Lot

- Le total annuel, le graphique mensuel et le résumé du mois précédent réutilisent l'agrégat des factures `paid` du propriétaire de la session.
- La requête Prisma est exécutée côté serveur et filtre `ownerId` à partir de la session authentifiée. Les montants restent calculés en centimes et affichés en USD, comme dans V1.
- Le mois résumé suit la date d'émission : le schéma ne fournit pas de date de paiement.
- Les autres mesures, auteurs, utilisateurs, produits, pays et notifications n'ont pas de contrat de données correspondant et restent en état vide explicite.

## Validation

- Tests ciblés : PASS, 14/14; suite complète : PASS, 182/182; lint : PASS; build de production : PASS, 116 routes.
- Revue visuelle authentifiée aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL jusqu'à validation runtime et visuelle; seul le panneau de ventes et la synthèse mensuelle sont reliés aux factures.
