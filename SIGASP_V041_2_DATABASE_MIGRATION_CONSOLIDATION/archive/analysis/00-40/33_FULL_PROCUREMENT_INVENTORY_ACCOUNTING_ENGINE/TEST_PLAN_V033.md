# Tests V033

## Workflow
- DRAFT → SUBMITTED
- SUBMITTED → APPROVED
- transition interdite refusée

## Procurement
- commande uniquement après APPROVED
- lignes copiées dans la commande
- réception crée les lignes et couches

## Inventory
- OUT insuffisant refusé
- FIFO / FEFO déterministes
- verrouillage concurrent
- réservation atomique

## Accounting
- événement sans règle refusé
- règle inactive refusée
- écriture générée équilibrée
- événement passe à POSTED

## CI
- migration PostgreSQL
- seeds
- tests intégration
- rollback
