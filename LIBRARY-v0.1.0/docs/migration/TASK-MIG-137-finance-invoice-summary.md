# MIG-137 — synthèse financière basée sur les factures

## Correspondance

- Source Gull historique : `TEMPLATE/apps/web/features/finance/FinanceDashboard.jsx`.
- Cible : `/finance`, `apps/web/app/(protected)/finance/page.js` et `components/finance/FinanceDashboard.jsx`.
- Contrat : modèle `Invoice`, propriétaire, montant décimal et états `pending`/`paid`.

## Lot

- Les factures en attente alimentent la somme des créances clients; les factures payées alimentent le chiffre d'affaires facturé.
- Les données sont filtrées côté serveur par le propriétaire de session. Les sommes utilisent des centimes entiers.
- Aucun solde de trésorerie, dette fournisseur, charge, capital ou résultat net n'est estimé à partir des factures.

## Validation

- Tests ciblés : PASS, 6/6; suite complète : PASS, 188/188; lint : PASS; build de production : PASS, 116 routes.
- Revue visuelle authentifiée aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : seuls les agrégats de factures sont réels; le reste requiert un journal comptable et la revue visuelle.
