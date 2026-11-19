# V041.6 — Business Services / Transactions / Accounting Integration

## Target business chain
Demande d'achat → approbation → commande → réception → mouvement de stock → valorisation FIFO/FEFO/CUMP → écriture comptable → audit.

## Transaction rules
- procurement state changes are atomic
- receipt and stock movement share a transaction boundary
- accounting posting is idempotent
- audit events are emitted for material state changes
- failures must roll back all dependent mutations

## Accounting
The accounting layer must follow the project's SYSCOHADA révisé requirements and the documented CUMP formula. Account mappings must be validated against the supplied accounting guide before production use.

## Status
NO-GO until repository/service tests run against the canonical live schema.
