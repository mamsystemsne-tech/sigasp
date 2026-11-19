CREATE INDEX IF NOT EXISTS idx_stock_movement_item_time
ON inventory.stock_movement(item_id, occurred_at);

CREATE INDEX IF NOT EXISTS idx_accounting_entry_source
ON finance.accounting_entry(source_event_type, source_event_id);

CREATE INDEX IF NOT EXISTS idx_audit_entity
ON audit.event(entity_type, entity_id, occurred_at);
