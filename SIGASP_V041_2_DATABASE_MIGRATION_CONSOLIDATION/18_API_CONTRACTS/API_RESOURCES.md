# Ressources API

## Procurement
- POST /api/v1/purchase-requests
- GET /api/v1/purchase-requests/{id}
- POST /api/v1/purchase-orders

## Inventory
- GET /api/v1/items
- GET /api/v1/stocks
- POST /api/v1/receipts
- POST /api/v1/transfers
- POST /api/v1/inventories

## Workflow
- GET /api/v1/tasks
- POST /api/v1/tasks/{id}/approve
- POST /api/v1/tasks/{id}/reject

## Finance
- GET /api/v1/accounting/entries
- GET /api/v1/accounting/journals
- POST /api/v1/accounting/rules

## Sync
- POST /api/v1/sync/push
- POST /api/v1/sync/pull
