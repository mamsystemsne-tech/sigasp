exports.up = async function up(knex) {
  if (!(await knex.schema.hasTable('purchase_request_suppliers'))) return;

  const isPostgres = ['pg', 'postgresql'].includes(knex.client.config.client);
  if (!(await knex.schema.hasColumn('purchase_request_suppliers', 'tenant_id'))) {
    await knex.schema.alterTable('purchase_request_suppliers', (table) => {
      if (isPostgres) table.uuid('tenant_id').nullable();
      else table.string('tenant_id', 36).nullable();
    });
  }

  await knex('purchase_request_suppliers')
    .whereNull('purchase_request_suppliers.tenant_id')
    .update({
      tenant_id: knex('purchase_requests')
        .select('tenant_id')
        .whereRaw('purchase_requests.id = purchase_request_suppliers.purchase_request_id')
    });

  const [{ count: unscopedRows }] = await knex('purchase_request_suppliers')
    .whereNull('tenant_id')
    .count('* as count');
  if (Number(unscopedRows) > 0) {
    throw new Error(`Cannot scope ${unscopedRows} purchase_request_suppliers rows without a tenant.`);
  }

  if (isPostgres) {
    await knex.schema.alterTable('purchase_request_suppliers', (table) => {
      table.uuid('tenant_id').notNullable().alter();
    });
    await knex.raw('CREATE INDEX IF NOT EXISTS purchase_request_suppliers_tenant_idx ON purchase_request_suppliers (tenant_id)');
    await knex.raw('ALTER TABLE purchase_request_suppliers ENABLE ROW LEVEL SECURITY');
    await knex.raw('ALTER TABLE purchase_request_suppliers FORCE ROW LEVEL SECURITY');
    await knex.raw('DROP POLICY IF EXISTS purchase_request_suppliers_tenant_isolation ON purchase_request_suppliers');
    await knex.raw(`CREATE POLICY purchase_request_suppliers_tenant_isolation ON purchase_request_suppliers
      FOR ALL USING (tenant_id::text = nullif(current_setting('app.tenant_id', true), ''))
      WITH CHECK (tenant_id::text = nullif(current_setting('app.tenant_id', true), ''))`);
  } else {
    await knex.schema.alterTable('purchase_request_suppliers', (table) => {
      table.string('tenant_id', 36).notNullable().alter();
      table.index(['tenant_id'], 'purchase_request_suppliers_tenant_idx');
    });
  }
};

exports.down = async function down(knex) {
  if (!(await knex.schema.hasTable('purchase_request_suppliers')) || !(await knex.schema.hasColumn('purchase_request_suppliers', 'tenant_id'))) return;

  if (['pg', 'postgresql'].includes(knex.client.config.client)) {
    await knex.raw('DROP POLICY IF EXISTS purchase_request_suppliers_tenant_isolation ON purchase_request_suppliers');
    await knex.raw('ALTER TABLE purchase_request_suppliers NO FORCE ROW LEVEL SECURITY');
    await knex.raw('ALTER TABLE purchase_request_suppliers DISABLE ROW LEVEL SECURITY');
  }
  await knex.schema.alterTable('purchase_request_suppliers', (table) => {
    table.dropIndex(['tenant_id'], 'purchase_request_suppliers_tenant_idx');
    table.dropColumn('tenant_id');
  });
};
