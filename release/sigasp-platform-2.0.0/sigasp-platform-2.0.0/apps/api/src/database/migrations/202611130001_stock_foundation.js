exports.up = async function up(knex) {
  await knex.schema.alterTable('users', (table) => {
    table.unique(['tenant_id', 'id'], 'users_tenant_id_id_unique');
  });

  await knex.schema.createTable('products', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.string('sku', 80).notNullable();
    table.string('name', 180).notNullable();
    table.text('description').notNullable().defaultTo('');
    table.string('unit', 40).notNullable().defaultTo('unit');
    table.boolean('is_active').notNullable().defaultTo(true);
    table.jsonb('metadata').notNullable().defaultTo('{}');
    table.uuid('created_by').nullable();
    table.uuid('updated_by').nullable();
    table.uuid('workflow_instance_id').nullable();
    table.integer('audit_version').notNullable().defaultTo(1);
    table.integer('version').notNullable().defaultTo(1);
    table.timestamp('deleted_at', { useTz: true }).nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'products_tenant_id_id_unique');
    table.unique(['tenant_id', 'sku'], 'products_tenant_sku_unique');
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'updated_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.index(['tenant_id', 'is_active', 'sku'], 'products_tenant_active_sku_idx');
  });

  await knex.schema.createTable('stock_entries', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.uuid('product_id').notNullable();
    table.string('operation', 3).notNullable();
    table.integer('quantity').notNullable();
    table.string('reference_code', 120).nullable();
    table.text('reason').notNullable();
    table.string('idempotency_key', 128).notNullable();
    table.uuid('created_by').nullable();
    table.uuid('workflow_instance_id').nullable();
    table.integer('audit_version').notNullable().defaultTo(1);
    table.jsonb('metadata').notNullable().defaultTo('{}');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'idempotency_key'], 'stock_entries_tenant_idempotency_unique');
    table.foreign(['tenant_id', 'product_id'])
      .references(['tenant_id', 'id']).inTable('products').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.check("operation IN ('IN', 'OUT')", [], 'stock_entries_operation_valid');
    table.check('quantity > 0', [], 'stock_entries_quantity_positive');
    table.index(['tenant_id', 'product_id', 'created_at', 'id'], 'stock_entries_tenant_product_created_idx');
  });

  for (const table of ['products', 'stock_entries']) {
    await knex.raw('ALTER TABLE ?? ENABLE ROW LEVEL SECURITY', [table]);
    await knex.raw('ALTER TABLE ?? FORCE ROW LEVEL SECURITY', [table]);
    await knex.raw(
      "CREATE POLICY ?? ON ?? USING (tenant_id::text = current_setting('app.tenant_id', true)) WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true))",
      [`${table}_tenant_isolation`, table],
    );
  }

  await knex.raw(`
    CREATE FUNCTION reject_stock_entry_mutation() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      RAISE EXCEPTION 'stock_entries is append-only'
        USING ERRCODE = '55000';
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER stock_entries_append_only
    BEFORE UPDATE OR DELETE ON stock_entries
    FOR EACH ROW EXECUTE FUNCTION reject_stock_entry_mutation();
  `);
};

exports.down = async function down(knex) {
  await knex.raw('DROP TRIGGER IF EXISTS stock_entries_append_only ON stock_entries');
  await knex.raw('DROP FUNCTION IF EXISTS reject_stock_entry_mutation()');
  await knex.schema.dropTableIfExists('stock_entries');
  await knex.schema.dropTableIfExists('products');
  await knex.schema.alterTable('users', (table) => {
    table.dropUnique(['tenant_id', 'id'], 'users_tenant_id_id_unique');
  });
};
