# ADR-0015 — Réception Procurement vers Stock/Lots

Statut : accepté sous délégation explicite du demandeur, le 19 novembre 2026.

## Contexte

Les réceptions Procurement étaient append-only et idempotentes, mais sans effet
sur le ledger Stock. Les quantités Procurement sont `NUMERIC(18,3)`, le ledger
Stock accepte des quantités entières, certains produits exigent un lot, et une
ligne de réception ne porte pas de destination. Les sources historiques ne
définissent ni conversions, ni destination, ni règles de création/ventilation
de lots. Cette décision borne le parcours au contrat cible existant plutôt que
d'inférer ces comportements.

## Décisions

- Une ligne de commande ayant un `productId` est stockable; une ligne sans
  `productId` reste une réception Procurement sans mouvement Stock.
- L'unité de la ligne de commande doit être strictement identique à l'unité
  courante du produit. Aucune conversion n'est faite; une différence est
  rejetée.
- La quantité d'une ligne stockable doit être entière et ne pas dépasser la
  capacité PostgreSQL `INTEGER` (`2 147 483 647`). Les fractions sont rejetées,
  sans arrondi.
- Toute ligne stockable exige un `locationId` actif et physique. Un emplacement
  virtuel n'est pas accepté pour cette réception.
- Pour un produit suivi par lot, la ligne exige un lot existant, actif, non
  expiré et rattaché au produit; le contrôle d'expiration existant est
  conservé. Une ligne de réception ne peut viser qu'un lot; la ventilation
  multi-lots d'une même ligne est hors périmètre.
- La création de la réception, des entrées Stock, des lignes append-only et de
  leurs audits se fait dans la même transaction tenant-scoped. Toute erreur
  annule l'ensemble. Le rejeu utilise la clé de réception et compare aussi
  quantité, emplacement et lot; il ne crée pas de mouvement supplémentaire.
- Une contrainte PostgreSQL lie chaque ligne stockable à son mouvement `IN`
  unique, du même tenant et produit, avec la même quantité. Les lignes sans
  produit ne peuvent référencer de mouvement.

## Hors périmètre

- Conversion d'unités, quantités fractionnaires en stock, création d'un lot au
  moment de la réception et ventilation d'une ligne en plusieurs lots.
- Réconciliation automatique des anciennes réceptions : leurs lignes restent
  sans mouvement associé car destination et lot ne peuvent être reconstruits
  avec certitude. Leur rapprochement est une opération distincte.
- Transferts différés, inventaire physique, ajustements, éliminations,
  catalogue MSI, seuils et rapprochement trois voies.

## Conséquences

- Le contrat OpenAPI de réception accepte `locationId` et `lotId` par ligne et
  retourne le `stockEntryId` associé, le cas échéant.
- La migration `202611190001_procurement_stock_receipts.js` est forward-only
  pour les environnements persistants; son `down` ne sert qu'aux bases jetables.
- L'intégration utilise `StockService.recordMovementInTransaction` avec le
  même `trx` et le même contexte RLS tenant-local que Procurement.

## Preuves

- [Analyse V23 Stock](../roadmap/V23-STOCK-SOURCE-ANALYSIS.md)
- [Stratégie de tests](../testing/TEST-STRATEGY.md)
- PostgreSQL 16 jetable : parcours achat approuvé → attribution → réception →
  Stock/Lots, rejeu idempotent, refus d'unité incompatible et d'emplacement
  virtuel, et rollback sur emplacement inexistant ou lot requis absent. Les
  48 tests PostgreSQL sur 10 fichiers passent; la migration V23 a aussi passé
  un cycle ciblé `down/up` sur cette base jetable.
