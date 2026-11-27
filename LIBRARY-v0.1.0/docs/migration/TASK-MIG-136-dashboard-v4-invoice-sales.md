# MIG-136 — ventes facturées pour Dashboard V4

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/dashboard.v4.html`, panneau « Sales Stats ».
- Cible : `/dashboard/v4`, `apps/web/app/(protected)/dashboard/v4/page.js`.
- Contrat : factures `paid` du compte authentifié, agrégées par date d'émission via le service serveur commun.

## Lot

- Le panneau de statistiques est relié au graphique mensuel, avec total accessible et absence explicite si l'année n'a pas de facture réglée.
- Les commissions, pays, entreprises, utilisateurs, ventes détaillées et données bancaires ne sont pas déduites de factures et restent vides.

## Validation

- Tests ciblés : PASS, 17/17; suite complète : PASS, 185/185; lint : PASS; build de production : PASS, 116 routes.
- Revue visuelle authentifiée aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : le graphique des ventes facturées est réel; le reste du dashboard et la revue visuelle demeurent en attente.
