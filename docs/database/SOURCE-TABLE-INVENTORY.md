# Inventaire initial des tables PostgreSQL source

Extraction statique des appels `createTable` et `alterTable` dans les 51 migrations. Cet inventaire n'est PAS un dictionnaire complet : colonnes, contraintes conditionnelles, vues et SQL dynamique doivent être examinés dans les migrations historiques.

- Tables créées explicitement : 38
- Tables modifiées explicitement : 26

## Tables créées
- `alerts`
- `device_registry`
- `document_attachments`
- `document_links`
- `document_versions`
- `documents`
- `internal_transfer_items`
- `internal_transfers`
- `manufacturers`
- `organizations`
- `payment_ledger`
- `permissions`
- `product_channels`
- `product_service_capabilities`
- `projects`
- `purchase_request_approvals`
- `purchase_request_items`
- `purchase_request_suppliers`
- `purchase_requests`
- `quote_items`
- `quotes`
- `refresh_tokens`
- `role_permissions`
- `roles`
- `stock_by_location`
- `stock_disposal_items`
- `stock_disposal_requests`
- `stock_ledger`
- `stock_movements`
- `sync_batches`
- `sync_conflicts`
- `sync_history`
- `sync_queue`
- `user_roles`
- `warehouse_locations`
- `warehouse_transfer_items`
- `warehouse_transfers`
- `warehouses`

## Tables modifiées
- `alerts`
- `audit_logs`
- `budgets`
- `internal_transfer_items`
- `internal_transfers`
- `organizations`
- `payments`
- `products`
- `projects`
- `purchase_items`
- `purchase_request_suppliers`
- `purchases`
- `refresh_tokens`
- `stock_by_location`
- `stock_disposal_items`
- `stock_disposal_requests`
- `stock_entries`
- `suppliers`
- `sync_history`
- `sync_logs`
- `users`
- `warehouse_locations`
- `warehouse_transfer_items`
- `warehouse_transfers`
- `warehouses`
- `workflow_steps`