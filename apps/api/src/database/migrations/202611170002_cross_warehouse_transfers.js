exports.up = async function up(knex) {
  await knex.schema.alterTable('stock_transfers', (table) => {
    table.uuid('destination_warehouse_id').nullable();
  });
  // The trusted, transactional backfill must bypass both tenant RLS and the row immutability guard.
  await knex.raw('ALTER TABLE stock_transfers NO FORCE ROW LEVEL SECURITY');
  await knex.raw('ALTER TABLE stock_transfers DISABLE TRIGGER stock_transfers_state_guard');
  await knex('stock_transfers')
    .update({ destination_warehouse_id: knex.ref('warehouse_id') });
  await knex.raw('ALTER TABLE stock_transfers ENABLE TRIGGER stock_transfers_state_guard');
  await knex.raw('ALTER TABLE stock_transfers FORCE ROW LEVEL SECURITY');
  await knex.schema.alterTable('stock_transfers', (table) => {
    table.uuid('destination_warehouse_id').notNullable().alter();
  });

  await knex.raw(`
    DO $$
    DECLARE
      constraint_name TEXT;
      source_columns SMALLINT[];
      destination_columns SMALLINT[];
    BEGIN
      SELECT ARRAY[
        (SELECT attnum FROM pg_attribute
          WHERE attrelid = 'public.stock_transfers'::regclass AND attname = 'tenant_id'),
        (SELECT attnum FROM pg_attribute
          WHERE attrelid = 'public.stock_transfers'::regclass AND attname = 'warehouse_id'),
        (SELECT attnum FROM pg_attribute
          WHERE attrelid = 'public.stock_transfers'::regclass AND attname = 'source_location_id')
      ] INTO source_columns;
      SELECT ARRAY[
        (SELECT attnum FROM pg_attribute
          WHERE attrelid = 'public.stock_transfers'::regclass AND attname = 'tenant_id'),
        (SELECT attnum FROM pg_attribute
          WHERE attrelid = 'public.stock_transfers'::regclass AND attname = 'warehouse_id'),
        (SELECT attnum FROM pg_attribute
          WHERE attrelid = 'public.stock_transfers'::regclass AND attname = 'destination_location_id')
      ] INTO destination_columns;

      FOR constraint_name IN
        SELECT conname FROM pg_constraint
        WHERE conrelid = 'public.stock_transfers'::regclass
          AND contype = 'f'
          AND (conkey = source_columns OR conkey = destination_columns)
      LOOP
        EXECUTE format('ALTER TABLE public.stock_transfers DROP CONSTRAINT %I', constraint_name);
      END LOOP;
    END;
    $$;
  `);

  await knex.schema.alterTable('stock_transfers', (table) => {
    table.foreign(
      ['tenant_id', 'destination_warehouse_id'],
      'stock_transfers_destination_warehouse_fk',
    ).references(['tenant_id', 'id']).inTable('warehouses').onDelete('RESTRICT');
    table.foreign(
      ['tenant_id', 'warehouse_id', 'source_location_id'],
      'stock_transfers_source_location_scope_fk',
    ).references(['tenant_id', 'warehouse_id', 'id'])
      .inTable('warehouse_locations').onDelete('RESTRICT');
    table.foreign(
      ['tenant_id', 'destination_warehouse_id', 'destination_location_id'],
      'stock_transfers_destination_location_scope_fk',
    ).references(['tenant_id', 'warehouse_id', 'id'])
      .inTable('warehouse_locations').onDelete('RESTRICT');
  });
  await knex.raw(`
    CREATE FUNCTION enforce_stock_transfer_destination_warehouse_immutable()
    RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF OLD.destination_warehouse_id IS DISTINCT FROM NEW.destination_warehouse_id THEN
        RAISE EXCEPTION 'stock transfer destination warehouse is immutable'
          USING ERRCODE = '55000';
      END IF;
      RETURN NEW;
    END;
    $$
  `);
  await knex.raw(`
    CREATE TRIGGER stock_transfers_destination_warehouse_immutable
    BEFORE UPDATE OF destination_warehouse_id ON stock_transfers
    FOR EACH ROW
    EXECUTE FUNCTION enforce_stock_transfer_destination_warehouse_immutable()
  `);
};

exports.down = async function down(knex) {
  await knex.raw(
    'DROP TRIGGER IF EXISTS stock_transfers_destination_warehouse_immutable ON stock_transfers',
  );
  await knex.raw(
    'DROP FUNCTION IF EXISTS enforce_stock_transfer_destination_warehouse_immutable()',
  );
  await knex.schema.alterTable('stock_transfers', (table) => {
    table.dropForeign(
      ['tenant_id', 'destination_warehouse_id'],
      'stock_transfers_destination_warehouse_fk',
    );
    table.dropForeign(
      ['tenant_id', 'warehouse_id', 'source_location_id'],
      'stock_transfers_source_location_scope_fk',
    );
    table.dropForeign(
      ['tenant_id', 'destination_warehouse_id', 'destination_location_id'],
      'stock_transfers_destination_location_scope_fk',
    );
  });

  await knex.raw(`
    ALTER TABLE stock_transfers
      ADD CONSTRAINT stock_transfers_source_location_legacy_fk
      FOREIGN KEY (tenant_id, warehouse_id, source_location_id)
      REFERENCES warehouse_locations (tenant_id, warehouse_id, id)
      ON DELETE RESTRICT,
      ADD CONSTRAINT stock_transfers_destination_location_legacy_fk
      FOREIGN KEY (tenant_id, warehouse_id, destination_location_id)
      REFERENCES warehouse_locations (tenant_id, warehouse_id, id)
      ON DELETE RESTRICT
  `);
  await knex.schema.alterTable('stock_transfers', (table) => {
    table.dropColumn('destination_warehouse_id');
  });
};
