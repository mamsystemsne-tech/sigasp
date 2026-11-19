const isPostgresClient = (knex) => ['pg', 'postgresql'].includes(knex.client.config.client);

function tenantColumn(table, knex, name = 'tenant_id') {
  if (isPostgresClient(knex)) {
    table.uuid(name).notNullable();
  } else {
    table.string(name, 36).notNullable();
  }
}

function tenantColumns(table, knex) {
  tenantColumn(table, knex);
  table.integer('organization_id').unsigned().notNullable();
}

function jsonColumn(table, knex, name, nullable = false) {
  const column = isPostgresClient(knex) ? table.jsonb(name) : table.json(name);
  if (nullable) {
    return column.nullable();
  }
  return column.notNullable().defaultTo('{}');
}

async function createTableIfMissing(knex, tableName, callback) {
  const exists = await knex.schema.hasTable(tableName);
  if (!exists) {
    await knex.schema.createTable(tableName, callback);
  }
}

async function addColumnIfMissing(knex, tableName, columnName, callback) {
  const tableExists = await knex.schema.hasTable(tableName);
  if (!tableExists) {
    return;
  }

  const columnExists = await knex.schema.hasColumn(tableName, columnName);
  if (!columnExists) {
    await knex.schema.alterTable(tableName, callback);
  }
}

async function ensureRls(knex, tableName) {
  if (!isPostgresClient(knex)) {
    return;
  }

  const policyName = `${tableName}_tenant_isolation`;
  await knex.raw(`ALTER TABLE "${tableName}" ENABLE ROW LEVEL SECURITY`);
  await knex.raw(`ALTER TABLE "${tableName}" FORCE ROW LEVEL SECURITY`);
  await knex.raw(`DROP POLICY IF EXISTS "${policyName}" ON "${tableName}"`);
  await knex.raw(`
    CREATE POLICY "${policyName}" ON "${tableName}"
    FOR ALL
    USING (
      tenant_id::text = current_setting('app.tenant_id', true) OR
      organization_id::text = current_setting('app.organization_id', true)
    )
    WITH CHECK (
      tenant_id::text = current_setting('app.tenant_id', true) OR
      organization_id::text = current_setting('app.organization_id', true)
    )
  `);
}

async function dropRls(knex, tableName) {
  if (!isPostgresClient(knex)) {
    return;
  }

  await knex.raw(`DROP POLICY IF EXISTS "${tableName}_tenant_isolation" ON "${tableName}"`);
  await knex.raw(`ALTER TABLE "${tableName}" DISABLE ROW LEVEL SECURITY`);
}

exports.up = async function up(knex) {
  await addColumnIfMissing(knex, 'organizations', 'code', (table) => table.string('code', 80).nullable());
  await addColumnIfMissing(knex, 'organizations', 'organization_type', (table) => table.string('organization_type', 80).nullable());
  await addColumnIfMissing(knex, 'organizations', 'primary_currency', (table) => table.string('primary_currency', 10).nullable());
  await addColumnIfMissing(knex, 'organizations', 'status', (table) => table.string('status', 40).notNullable().defaultTo('ACTIVE'));

  await addColumnIfMissing(knex, 'users', 'first_name', (table) => table.string('first_name', 120).nullable());
  await addColumnIfMissing(knex, 'users', 'last_name', (table) => table.string('last_name', 120).nullable());
  await addColumnIfMissing(knex, 'users', 'phone', (table) => table.string('phone', 60).nullable());
  await addColumnIfMissing(knex, 'users', 'is_active', (table) => table.boolean('is_active').notNullable().defaultTo(true));

  await addColumnIfMissing(knex, 'programs', 'code', (table) => table.string('code', 80).nullable());
  await addColumnIfMissing(knex, 'projects', 'program_id', (table) => table.integer('program_id').unsigned().nullable().references('id').inTable('programs').onDelete('SET NULL'));
  await addColumnIfMissing(knex, 'projects', 'code', (table) => table.string('code', 80).nullable());
  await addColumnIfMissing(knex, 'projects', 'start_date', (table) => table.date('start_date').nullable());
  await addColumnIfMissing(knex, 'projects', 'end_date', (table) => table.date('end_date').nullable());
  await addColumnIfMissing(knex, 'projects', 'budget_amount', (table) => table.decimal('budget_amount', 15, 2).notNullable().defaultTo(0));
  await addColumnIfMissing(knex, 'program_activities', 'project_id', (table) => table.integer('project_id').unsigned().nullable().references('id').inTable('projects').onDelete('SET NULL'));
  await addColumnIfMissing(knex, 'program_activities', 'budget_amount', (table) => table.decimal('budget_amount', 15, 2).notNullable().defaultTo(0));

  await addColumnIfMissing(knex, 'donors', 'contact', (table) => table.text('contact').nullable());
  await addColumnIfMissing(knex, 'suppliers', 'category', (table) => table.string('category', 120).nullable());
  await addColumnIfMissing(knex, 'warehouses', 'type', (table) => table.string('type', 80).nullable());
  await addColumnIfMissing(knex, 'warehouse_locations', 'code', (table) => table.string('code', 120).nullable());
  await addColumnIfMissing(knex, 'purchase_requests', 'program_id', (table) => table.integer('program_id').unsigned().nullable().references('id').inTable('programs').onDelete('SET NULL'));
  await addColumnIfMissing(knex, 'purchases', 'quote_id', (table) => table.integer('quote_id').unsigned().nullable().references('id').inTable('quotes').onDelete('SET NULL'));
  await addColumnIfMissing(knex, 'payments', 'commitment_id', (table) => table.integer('commitment_id').unsigned().nullable());
  await addColumnIfMissing(knex, 'documents', 'document_type', (table) => table.string('document_type', 100).nullable());
  await addColumnIfMissing(knex, 'documents', 'reference', (table) => table.string('reference', 150).nullable());
  await addColumnIfMissing(knex, 'device_registry', 'user_id', (table) => table.bigInteger('user_id').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL'));
  await addColumnIfMissing(knex, 'device_registry', 'name', (table) => table.string('name', 150).nullable());

  await createTableIfMissing(knex, 'supplier_contracts', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.bigInteger('supplier_id').unsigned().notNullable();
    table.string('reference', 150).notNullable();
    table.date('start_date').nullable();
    table.date('end_date').nullable();
    table.decimal('amount', 15, 2).notNullable().defaultTo(0);
    table.string('currency', 10).notNullable().defaultTo('USD');
    table.string('status', 50).notNullable().defaultTo('ACTIVE');
    jsonColumn(table, knex, 'metadata');
    table.bigInteger('created_by').unsigned().nullable();
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('supplier_id').references('id').inTable('suppliers').onDelete('CASCADE');
    table.foreign('created_by').references('id').inTable('users').onDelete('SET NULL');
    table.index(['tenant_id', 'organization_id']);
    table.index(['supplier_id']);
    table.unique(['organization_id', 'reference']);
  });

  await createTableIfMissing(knex, 'product_categories', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.string('code', 80).notNullable();
    table.string('label', 255).notNullable();
    table.string('status', 50).notNullable().defaultTo('ACTIVE');
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.unique(['organization_id', 'code']);
    table.index(['tenant_id', 'organization_id']);
  });

  await createTableIfMissing(knex, 'product_types', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.string('code', 80).notNullable();
    table.string('label', 255).notNullable();
    table.string('status', 50).notNullable().defaultTo('ACTIVE');
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.unique(['organization_id', 'code']);
    table.index(['tenant_id', 'organization_id']);
  });

  await addColumnIfMissing(knex, 'products', 'category_id', (table) => table.integer('category_id').unsigned().nullable().references('id').inTable('product_categories').onDelete('SET NULL'));
  await addColumnIfMissing(knex, 'products', 'type_id', (table) => table.integer('type_id').unsigned().nullable().references('id').inTable('product_types').onDelete('SET NULL'));

  await createTableIfMissing(knex, 'product_lots', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.bigInteger('product_id').unsigned().notNullable();
    table.string('lot_number', 150).notNullable();
    table.date('manufactured_at').nullable();
    table.date('expires_at').nullable();
    table.string('status', 50).notNullable().defaultTo('ACTIVE');
    jsonColumn(table, knex, 'metadata');
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('product_id').references('id').inTable('products').onDelete('CASCADE');
    table.unique(['organization_id', 'product_id', 'lot_number']);
    table.index(['tenant_id', 'organization_id']);
    table.index(['product_id', 'expires_at']);
  });

  await createTableIfMissing(knex, 'cold_chain_profiles', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.bigInteger('product_id').unsigned().notNullable();
    table.decimal('temperature_min', 6, 2).notNullable();
    table.decimal('temperature_max', 6, 2).notNullable();
    table.string('unit', 10).notNullable().defaultTo('C');
    table.string('status', 50).notNullable().defaultTo('ACTIVE');
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('product_id').references('id').inTable('products').onDelete('CASCADE');
    table.unique(['organization_id', 'product_id']);
    table.index(['tenant_id', 'organization_id']);
  });

  await createTableIfMissing(knex, 'purchase_receipts', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.bigInteger('purchase_id').unsigned().notNullable();
    table.date('received_at').notNullable();
    table.string('status', 50).notNullable().defaultTo('DRAFT');
    table.text('notes').nullable();
    table.bigInteger('created_by').unsigned().nullable();
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('purchase_id').references('id').inTable('purchases').onDelete('CASCADE');
    table.foreign('created_by').references('id').inTable('users').onDelete('SET NULL');
    table.index(['tenant_id', 'organization_id']);
    table.index(['purchase_id', 'status']);
  });

  await createTableIfMissing(knex, 'purchase_receipt_lines', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.integer('receipt_id').unsigned().notNullable();
    table.bigInteger('product_id').unsigned().notNullable();
    table.integer('lot_id').unsigned().nullable();
    table.decimal('quantity', 14, 3).notNullable();
    table.text('notes').nullable();
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('receipt_id').references('id').inTable('purchase_receipts').onDelete('CASCADE');
    table.foreign('product_id').references('id').inTable('products').onDelete('RESTRICT');
    table.foreign('lot_id').references('id').inTable('product_lots').onDelete('SET NULL');
    table.index(['tenant_id', 'organization_id']);
    table.index(['receipt_id']);
    table.index(['product_id', 'lot_id']);
  });

  await createTableIfMissing(knex, 'stocks', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.integer('warehouse_id').unsigned().notNullable();
    table.integer('location_id').unsigned().nullable();
    table.bigInteger('product_id').unsigned().notNullable();
    table.integer('lot_id').unsigned().nullable();
    table.decimal('quantity', 14, 3).notNullable().defaultTo(0);
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('warehouse_id').references('id').inTable('warehouses').onDelete('CASCADE');
    table.foreign('location_id').references('id').inTable('warehouse_locations').onDelete('SET NULL');
    table.foreign('product_id').references('id').inTable('products').onDelete('CASCADE');
    table.foreign('lot_id').references('id').inTable('product_lots').onDelete('SET NULL');
    table.unique(['organization_id', 'warehouse_id', 'location_id', 'product_id', 'lot_id']);
    table.index(['tenant_id', 'organization_id']);
    table.index(['warehouse_id', 'product_id']);
  });

  await addColumnIfMissing(knex, 'stock_movements', 'lot_id', (table) => table.integer('lot_id').unsigned().nullable().references('id').inTable('product_lots').onDelete('SET NULL'));
  await addColumnIfMissing(knex, 'stock_ledger', 'lot_id', (table) => table.integer('lot_id').unsigned().nullable().references('id').inTable('product_lots').onDelete('SET NULL'));

  await createTableIfMissing(knex, 'distributions', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.integer('program_id').unsigned().notNullable();
    table.string('destination', 255).notNullable();
    table.date('distributed_at').notNullable();
    table.string('status', 50).notNullable().defaultTo('DRAFT');
    table.bigInteger('created_by').unsigned().nullable();
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('program_id').references('id').inTable('programs').onDelete('CASCADE');
    table.foreign('created_by').references('id').inTable('users').onDelete('SET NULL');
    table.index(['tenant_id', 'organization_id']);
    table.index(['program_id', 'distributed_at']);
  });

  await createTableIfMissing(knex, 'distribution_lines', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.integer('distribution_id').unsigned().notNullable();
    table.bigInteger('product_id').unsigned().notNullable();
    table.integer('lot_id').unsigned().nullable();
    table.decimal('quantity', 14, 3).notNullable();
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('distribution_id').references('id').inTable('distributions').onDelete('CASCADE');
    table.foreign('product_id').references('id').inTable('products').onDelete('RESTRICT');
    table.foreign('lot_id').references('id').inTable('product_lots').onDelete('SET NULL');
    table.index(['tenant_id', 'organization_id']);
    table.index(['distribution_id']);
  });

  await createTableIfMissing(knex, 'budget_lines', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.integer('budget_id').unsigned().notNullable();
    table.integer('activity_id').unsigned().nullable();
    table.decimal('amount', 15, 2).notNullable().defaultTo(0);
    table.string('currency', 10).notNullable().defaultTo('USD');
    table.text('notes').nullable();
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('budget_id').references('id').inTable('budgets').onDelete('CASCADE');
    table.foreign('activity_id').references('id').inTable('program_activities').onDelete('SET NULL');
    table.index(['tenant_id', 'organization_id']);
    table.index(['budget_id']);
  });

  await createTableIfMissing(knex, 'commitments', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.bigInteger('purchase_id').unsigned().notNullable();
    table.decimal('amount', 15, 2).notNullable().defaultTo(0);
    table.string('currency', 10).notNullable().defaultTo('USD');
    table.string('status', 50).notNullable().defaultTo('OPEN');
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('purchase_id').references('id').inTable('purchases').onDelete('CASCADE');
    table.index(['tenant_id', 'organization_id']);
    table.index(['purchase_id', 'status']);
  });

  await createTableIfMissing(knex, 'accounting_accounts', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.string('number', 80).notNullable();
    table.string('label', 255).notNullable();
    table.string('account_type', 80).notNullable();
    table.string('status', 50).notNullable().defaultTo('ACTIVE');
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.unique(['organization_id', 'number']);
    table.index(['tenant_id', 'organization_id']);
  });

  await createTableIfMissing(knex, 'accounting_journals', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.string('name', 255).notNullable();
    table.string('code', 80).nullable();
    table.string('status', 50).notNullable().defaultTo('ACTIVE');
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.unique(['organization_id', 'name']);
    table.index(['tenant_id', 'organization_id']);
  });

  await createTableIfMissing(knex, 'accounting_entries', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.integer('journal_id').unsigned().notNullable();
    table.date('entry_date').notNullable();
    table.string('reference', 150).nullable();
    table.string('status', 50).notNullable().defaultTo('DRAFT');
    table.bigInteger('created_by').unsigned().nullable();
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('journal_id').references('id').inTable('accounting_journals').onDelete('CASCADE');
    table.foreign('created_by').references('id').inTable('users').onDelete('SET NULL');
    table.index(['tenant_id', 'organization_id']);
    table.index(['journal_id', 'entry_date']);
  });

  await createTableIfMissing(knex, 'accounting_entry_lines', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.integer('entry_id').unsigned().notNullable();
    table.integer('account_id').unsigned().notNullable();
    table.decimal('debit', 15, 2).notNullable().defaultTo(0);
    table.decimal('credit', 15, 2).notNullable().defaultTo(0);
    table.text('description').nullable();
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('entry_id').references('id').inTable('accounting_entries').onDelete('CASCADE');
    table.foreign('account_id').references('id').inTable('accounting_accounts').onDelete('RESTRICT');
    table.index(['tenant_id', 'organization_id']);
    table.index(['entry_id']);
    table.index(['account_id']);
  });

  await createTableIfMissing(knex, 'notifications', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.bigInteger('user_id').unsigned().notNullable();
    table.string('title', 255).notNullable();
    table.text('message').notNullable();
    table.boolean('read').notNullable().defaultTo(false);
    table.timestamp('read_at', { useTz: true }).nullable();
    jsonColumn(table, knex, 'metadata');
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.index(['tenant_id', 'organization_id']);
    table.index(['user_id', 'read']);
  });

  await createTableIfMissing(knex, 'entity_documents', (table) => {
    table.increments('id').primary();
    tenantColumns(table, knex);
    table.integer('document_id').unsigned().notNullable();
    table.string('entity_type', 100).notNullable();
    table.bigInteger('entity_id').unsigned().notNullable();
    table.string('relation_type', 100).notNullable().defaultTo('ATTACHMENT');
    table.bigInteger('created_by').unsigned().nullable();
    table.timestamps(true, true);

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('document_id').references('id').inTable('documents').onDelete('CASCADE');
    table.foreign('created_by').references('id').inTable('users').onDelete('SET NULL');
    table.index(['tenant_id', 'organization_id']);
    table.index(['entity_type', 'entity_id']);
    table.unique(['organization_id', 'document_id', 'entity_type', 'entity_id', 'relation_type']);
  });

  const rlsTables = [
    'supplier_contracts',
    'product_categories',
    'product_types',
    'product_lots',
    'cold_chain_profiles',
    'purchase_receipts',
    'purchase_receipt_lines',
    'stocks',
    'distributions',
    'distribution_lines',
    'budget_lines',
    'commitments',
    'accounting_accounts',
    'accounting_journals',
    'accounting_entries',
    'accounting_entry_lines',
    'notifications',
    'entity_documents'
  ];

  for (const table of rlsTables) {
    await ensureRls(knex, table);
  }
};

exports.down = async function down(knex) {
  const tables = [
    'entity_documents',
    'notifications',
    'accounting_entry_lines',
    'accounting_entries',
    'accounting_journals',
    'accounting_accounts',
    'commitments',
    'budget_lines',
    'distribution_lines',
    'distributions',
    'stocks',
    'purchase_receipt_lines',
    'purchase_receipts',
    'cold_chain_profiles',
    'product_lots',
    'product_types',
    'product_categories',
    'supplier_contracts'
  ];

  for (const table of tables) {
    await dropRls(knex, table);
    await knex.schema.dropTableIfExists(table);
  }
};
