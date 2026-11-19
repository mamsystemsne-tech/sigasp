# Matrice de traçabilité V023

| Exigence | Use Case | UML | ERD/SQL | Test |
|---|---|---|---|---|
| Achat | UC_02_PROCUREMENT | ACT_06 | procurement.* | AT01 |
| Réception | UC_03_INVENTORY | ACT_08 | inventory.stock_movement | AT02 |
| CUMP | UC_03_INVENTORY | ACT_08 | inventory.inventory_policy | AT03 |
| Workflow | UC_04_WORKFLOW | SEQ_13 | sec.*, procurement.* | AT04 |
| Transfert | UC_03_INVENTORY | ACT_09 | inventory.stock_movement | AT05 |
| Inventaire | UC_03_INVENTORY | ACT_10 | inventory.* | AT06 |
| Quarantaine | UC_03_INVENTORY | ACT_11 | inventory.* | AT07 |
| Offline | UC_05_OFFLINE_INTEGRATION | SEQ_15 | audit.event | AT08 |
| Comptabilisation achat | Finance | SEQ comptable | finance.* | AT09 |
| Clôture stock | Finance | ACT clôture | finance.*, inventory.* | AT10 |
| Rollback | Transverse | Transaction | SQL | AT11 |
| Concurrence | Transverse | Transaction | SQL | AT12 |
