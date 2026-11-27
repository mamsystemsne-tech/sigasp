exports.up = async function up(knex) {
  await knex.schema.alterTable('stock_entries', (table) => {
    table.unique(['tenant_id', 'id'], 'stock_entries_tenant_id_id_unique');
  });

  await knex.schema.alterTable('purchase_receipt_lines', (table) => {
    table.uuid('stock_entry_id').nullable();
    table.unique(
      ['tenant_id', 'stock_entry_id'],
      'purchase_receipt_lines_tenant_stock_entry_unique',
    );
    table.foreign(
      ['tenant_id', 'stock_entry_id'],
      'purchase_receipt_lines_tenant_stock_entry_fk',
    )
      .references(['tenant_id', 'id'])
      .inTable('stock_entries')
      .onDelete('RESTRICT');
  });

  await knex.raw(`
    CREATE FUNCTION enforce_purchase_receipt_stock_entry() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      order_product_id uuid;
      movement_product_id uuid;
      movement_operation text;
      movement_quantity integer;
    BEGIN
      SELECT product_id INTO order_product_id
        FROM purchase_order_lines
        WHERE tenant_id = NEW.tenant_id
          AND purchase_order_id = NEW.purchase_order_id
          AND id = NEW.purchase_order_line_id;

      IF order_product_id IS NULL THEN
        IF NEW.stock_entry_id IS NOT NULL THEN
          RAISE EXCEPTION 'non-stock receipt line cannot link a stock entry'
            USING ERRCODE = '23514';
        END IF;
        RETURN NEW;
      END IF;

      IF NEW.stock_entry_id IS NULL THEN
        RAISE EXCEPTION 'stock receipt line requires a stock entry'
          USING ERRCODE = '23514';
      END IF;

      IF NEW.quantity_received <> trunc(NEW.quantity_received) THEN
        RAISE EXCEPTION 'stock receipt quantity must be an integer'
          USING ERRCODE = '23514';
      END IF;

      SELECT product_id, operation, quantity
        INTO movement_product_id, movement_operation, movement_quantity
        FROM stock_entries
        WHERE tenant_id = NEW.tenant_id AND id = NEW.stock_entry_id;

      IF NOT FOUND
        OR movement_product_id <> order_product_id
        OR movement_operation <> 'IN'
        OR movement_quantity <> NEW.quantity_received THEN
        RAISE EXCEPTION 'receipt stock entry does not match the purchase line'
          USING ERRCODE = '23514';
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER purchase_receipt_lines_stock_entry_guard
    BEFORE INSERT ON purchase_receipt_lines
    FOR EACH ROW EXECUTE FUNCTION enforce_purchase_receipt_stock_entry();
  `);
};

exports.down = async function down(knex) {
  await knex.raw(
    'DROP TRIGGER IF EXISTS purchase_receipt_lines_stock_entry_guard ON purchase_receipt_lines',
  );
  await knex.raw('DROP FUNCTION IF EXISTS enforce_purchase_receipt_stock_entry()');
  await knex.schema.alterTable('purchase_receipt_lines', (table) => {
    table.dropForeign(
      ['tenant_id', 'stock_entry_id'],
      'purchase_receipt_lines_tenant_stock_entry_fk',
    );
    table.dropUnique(
      ['tenant_id', 'stock_entry_id'],
      'purchase_receipt_lines_tenant_stock_entry_unique',
    );
    table.dropColumn('stock_entry_id');
  });
  await knex.schema.alterTable('stock_entries', (table) => {
    table.dropUnique(['tenant_id', 'id'], 'stock_entries_tenant_id_id_unique');
  });
};
