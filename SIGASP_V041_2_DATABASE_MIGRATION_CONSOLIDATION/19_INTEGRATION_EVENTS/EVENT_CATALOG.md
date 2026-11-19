# Catalogue d'événements

| Événement | Producteur | Consommateur |
|---|---|---|
| PurchaseRequestApproved | Procurement/Workflow | Procurement |
| GoodsReceived | Inventory | Finance, Reporting |
| StockTransferred | Inventory | Reporting |
| InventoryAdjusted | Inventory | Finance, Audit |
| AccountingEntryPosted | Finance | Reporting |
| SyncConflictDetected | Offline | User/Audit |

Chaque événement doit comporter un identifiant, une date, un correlationId et une version de schéma.
