const LEGACY_WAREHOUSE = {
  code: 'LEGACY',
  name: 'Stock historique non localisé',
};
const LEGACY_LOCATION = {
  code: 'UNALLOCATED',
  name: 'Emplacement historique non localisé',
};

exports.up = async function up(knex) {
  await knex.schema.createTable('warehouses', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.string('code', 80).notNullable();
    table.string('name', 180).notNullable();
    table.boolean('is_active').notNullable().defaultTo(true);
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'warehouses_tenant_id_id_unique');
    table.unique(['tenant_id', 'code'], 'warehouses_tenant_code_unique');
    table.index(['tenant_id', 'is_active', 'code'], 'warehouses_tenant_active_code_idx');
  });

  await knex.schema.createTable('warehouse_locations', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable();
    table.uuid('warehouse_id').notNullable();
    table.string('code', 80).notNullable();
    table.string('name', 180).notNullable();
    table.boolean('is_active').notNullable().defaultTo(true);
    table.boolean('is_virtual').notNullable().defaultTo(false);
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'warehouse_locations_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'warehouse_id', 'code'],
      'warehouse_locations_tenant_warehouse_code_unique',
    );
    table.foreign(['tenant_id', 'warehouse_id'])
      .references(['tenant_id', 'id']).inTable('warehouses').onDelete('RESTRICT');
    table.index(
      ['tenant_id', 'warehouse_id', 'is_active', 'code'],
      'warehouse_locations_tenant_warehouse_active_code_idx',
    );
  });

  await knex.schema.alterTable('stock_entries', (table) => {
    table.uuid('location_id').nullable();
    table.foreign(['tenant_id', 'location_id'], 'stock_entries_tenant_location_fk')
      .references(['tenant_id', 'id'])
      .inTable('warehouse_locations')
      .onDelete('RESTRICT');
    table.index(
      ['tenant_id', 'product_id', 'location_id', 'created_at', 'id'],
      'stock_entries_tenant_product_location_created_idx',
    );
  });

  const tenants = await knex('tenants').select('id');
  for (const tenant of tenants) {
    const [insertedWarehouse] = await knex('warehouses')
      .insert({
        tenant_id: tenant.id,
        ...LEGACY_WAREHOUSE,
      })
      .onConflict(['tenant_id', 'code'])
      .ignore()
      .returning(['id']);
    const warehouse = insertedWarehouse || await knex('warehouses')
      .where({ tenant_id: tenant.id, code: LEGACY_WAREHOUSE.code })
      .first(['id']);

    await knex('warehouse_locations')
      .insert({
        tenant_id: tenant.id,
        warehouse_id: warehouse.id,
        ...LEGACY_LOCATION,
        is_virtual: true,
      })
      .onConflict(['tenant_id', 'warehouse_id', 'code'])
      .ignore();
  }

  for (const table of ['warehouses', 'warehouse_locations']) {
    await knex.raw('ALTER TABLE ?? ENABLE ROW LEVEL SECURITY', [table]);
    await knex.raw('ALTER TABLE ?? FORCE ROW LEVEL SECURITY', [table]);
    await knex.raw(
      "CREATE POLICY ?? ON ?? USING (tenant_id::text = current_setting('app.tenant_id', true)) WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true))",
      [`${table}_tenant_isolation`, table],
    );
  }
};

exports.down = async function down(knex) {
  await knex.schema.alterTable('stock_entries', (table) => {
    table.dropForeign(['tenant_id', 'location_id'], 'stock_entries_tenant_location_fk');
    table.dropIndex(
      ['tenant_id', 'product_id', 'location_id', 'created_at', 'id'],
      'stock_entries_tenant_product_location_created_idx',
    );
    table.dropColumn('location_id');
  });
  await knex.schema.dropTableIfExists('warehouse_locations');
  await knex.schema.dropTableIfExists('warehouses');
};
