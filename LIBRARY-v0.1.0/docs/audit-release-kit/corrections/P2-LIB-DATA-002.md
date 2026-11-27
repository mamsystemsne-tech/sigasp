# Décision — LIB-DATA-002 / stock et panier

- Date : 2026-11-19
- Finding : `LIB-DATA-002`
- Statut : `ACCEPTED_SCOPE`
- Décision : ADR-008
- Branche locale : `main`

## Décision retenue

Le panier est une sélection/revue, pas une commande. Aucun paiement, réservation ou décrément transactionnel de stock n'est promis en V1. `Product.stockStatus` reste un indicateur de disponibilité; il ne représente pas une quantité inventoriée ni une garantie de disponibilité au checkout.

## Conséquences

- Le risque de concurrence sur un inventaire réel est accepté uniquement parce qu'aucune vente n'est finalisée.
- Ne pas présenter `/checkout` comme une commande confirmée.
- Avant toute vente: définir modèle de stock quantifié, réservation, cohérence transactionnelle et comportements d'indisponibilité, puis exécuter des tests d'intégration PostgreSQL.

Les tests UI/API du panier ne prouvent pas la réservation ou la cohérence d'un inventaire réel; aucune intégration PostgreSQL n'a été exécutée.
