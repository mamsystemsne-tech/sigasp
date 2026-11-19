const isPostgres = (knex) => ['pg', 'postgresql'].includes(knex.client.config.client);

function tenantId(table, knex) {
  if (isPostgres(knex)) {
    table.uuid('tenant_id').notNullable();
  } else {
    table.string('tenant_id', 36).notNullable();
  }
}

function jsonField(table, knex, name = 'metadata') {
  if (isPostgres(knex)) {
    table.jsonb(name).notNullable().defaultTo('{}');
  } else {
    table.json(name).notNullable().defaultTo('{}');
  }
}

function enterpriseColumns(table, knex) {
  tenantId(table, knex);
  table.integer('organization_id').unsigned().notNullable();
  table.bigInteger('workflow_instance_id').unsigned().nullable();
  table.bigInteger('created_by').unsigned().nullable();
  table.bigInteger('updated_by').unsigned().nullable();
  table.timestamp('deleted_at', { useTz: true }).nullable();
  table.integer('audit_version').unsigned().notNullable().defaultTo(1);
  table.string('sync_status', 30).notNullable().defaultTo('SYNCED');
  table.timestamps(true, true);

  table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
  table.foreign('created_by').references('id').inTable('users').onDelete('SET NULL');
  table.foreign('updated_by').references('id').inTable('users').onDelete('SET NULL');
  table.index(['tenant_id', 'organization_id']);
  table.index(['organization_id', 'sync_status']);
  table.index(['workflow_instance_id']);
  table.index(['deleted_at']);
}

async function createTable(knex, name, callback) {
  const exists = await knex.schema.hasTable(name);
  if (!exists) {
    await knex.schema.createTable(name, callback);
  }
}

async function addColumn(knex, tableName, columnName, callback) {
  const tableExists = await knex.schema.hasTable(tableName);
  if (!tableExists) return;
  const exists = await knex.schema.hasColumn(tableName, columnName);
  if (!exists) {
    await knex.schema.alterTable(tableName, callback);
  }
}

async function enableRls(knex, tableName) {
  if (!isPostgres(knex)) return;
  const policy = `${tableName}_tenant_isolation`;
  await knex.raw(`ALTER TABLE "${tableName}" ENABLE ROW LEVEL SECURITY`);
  await knex.raw(`ALTER TABLE "${tableName}" FORCE ROW LEVEL SECURITY`);
  await knex.raw(`DROP POLICY IF EXISTS "${policy}" ON "${tableName}"`);
  await knex.raw(`
    CREATE POLICY "${policy}" ON "${tableName}"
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

exports.up = async function up(knex) {
  const createdTables = [];
  const createEnterpriseTable = async (name, callback) => {
    await createTable(knex, name, (table) => {
      table.increments('id').primary();
      enterpriseColumns(table, knex);
      callback(table);
    });
    createdTables.push(name);
  };

  await addColumn(knex, 'purchases', 'program_id', (table) => table.integer('program_id').unsigned().nullable().references('id').inTable('programs').onDelete('SET NULL'));
  await addColumn(knex, 'purchases', 'project_id', (table) => table.integer('project_id').unsigned().nullable().references('id').inTable('projects').onDelete('SET NULL'));
  await addColumn(knex, 'purchases', 'activity_id', (table) => table.integer('activity_id').unsigned().nullable().references('id').inTable('program_activities').onDelete('SET NULL'));
  await addColumn(knex, 'purchases', 'donor_id', (table) => table.integer('donor_id').unsigned().nullable().references('id').inTable('donors').onDelete('SET NULL'));
  await addColumn(knex, 'purchases', 'grant_id', (table) => table.integer('grant_id').unsigned().nullable().references('id').inTable('grants').onDelete('SET NULL'));

  await addColumn(knex, 'payments', 'program_id', (table) => table.integer('program_id').unsigned().nullable().references('id').inTable('programs').onDelete('SET NULL'));
  await addColumn(knex, 'payments', 'project_id', (table) => table.integer('project_id').unsigned().nullable().references('id').inTable('projects').onDelete('SET NULL'));
  await addColumn(knex, 'payments', 'activity_id', (table) => table.integer('activity_id').unsigned().nullable().references('id').inTable('program_activities').onDelete('SET NULL'));
  await addColumn(knex, 'payments', 'donor_id', (table) => table.integer('donor_id').unsigned().nullable().references('id').inTable('donors').onDelete('SET NULL'));
  await addColumn(knex, 'payments', 'grant_id', (table) => table.integer('grant_id').unsigned().nullable().references('id').inTable('grants').onDelete('SET NULL'));

  await createEnterpriseTable('customer_groups', (table) => {
    table.string('code', 80).notNullable();
    table.string('name', 255).notNullable();
    table.text('description').nullable();
    table.unique(['organization_id', 'code']);
  });

  await createEnterpriseTable('customers', (table) => {
    table.integer('customer_group_id').unsigned().nullable().references('id').inTable('customer_groups').onDelete('SET NULL');
    table.string('code', 80).notNullable();
    table.string('name', 255).notNullable();
    table.string('type', 80).notNullable().defaultTo('ORGANIZATION');
    table.string('status', 50).notNullable().defaultTo('PROSPECT');
    table.string('email', 255).nullable();
    table.string('phone', 80).nullable();
    table.text('address').nullable();
    jsonField(table, knex);
    table.unique(['organization_id', 'code']);
    table.index(['customer_group_id']);
    table.index(['status']);
  });

  await createEnterpriseTable('customer_contacts', (table) => {
    table.integer('customer_id').unsigned().notNullable().references('id').inTable('customers').onDelete('CASCADE');
    table.string('name', 255).notNullable();
    table.string('email', 255).nullable();
    table.string('phone', 80).nullable();
    table.string('role', 120).nullable();
    table.boolean('is_primary').notNullable().defaultTo(false);
    table.index(['customer_id']);
  });

  await createEnterpriseTable('price_lists', (table) => {
    table.string('code', 80).notNullable();
    table.string('name', 255).notNullable();
    table.string('currency', 10).notNullable().defaultTo('USD');
    table.date('valid_from').nullable();
    table.date('valid_to').nullable();
    table.string('status', 50).notNullable().defaultTo('ACTIVE');
    table.unique(['organization_id', 'code']);
  });

  await createEnterpriseTable('price_list_items', (table) => {
    table.integer('price_list_id').unsigned().notNullable().references('id').inTable('price_lists').onDelete('CASCADE');
    table.bigInteger('product_id').unsigned().notNullable().references('id').inTable('products').onDelete('RESTRICT');
    table.decimal('unit_price', 15, 2).notNullable();
    table.decimal('min_quantity', 14, 3).notNullable().defaultTo(0);
    table.unique(['price_list_id', 'product_id', 'min_quantity']);
    table.index(['product_id']);
  });

  await createEnterpriseTable('sales_quotations', (table) => {
    table.integer('customer_id').unsigned().notNullable().references('id').inTable('customers').onDelete('RESTRICT');
    table.string('reference', 120).notNullable();
    table.date('quotation_date').notNullable();
    table.date('valid_until').nullable();
    table.string('status', 50).notNullable().defaultTo('DRAFT');
    table.decimal('total_amount', 15, 2).notNullable().defaultTo(0);
    table.string('currency', 10).notNullable().defaultTo('USD');
    table.text('notes').nullable();
    table.unique(['organization_id', 'reference']);
    table.index(['customer_id', 'status']);
  });

  await createEnterpriseTable('sales_quotation_lines', (table) => {
    table.integer('quotation_id').unsigned().notNullable().references('id').inTable('sales_quotations').onDelete('CASCADE');
    table.bigInteger('product_id').unsigned().notNullable().references('id').inTable('products').onDelete('RESTRICT');
    table.decimal('quantity', 14, 3).notNullable();
    table.decimal('unit_price', 15, 2).notNullable();
    table.decimal('line_total', 15, 2).notNullable().defaultTo(0);
    table.index(['quotation_id']);
  });

  await createEnterpriseTable('sales_orders', (table) => {
    table.integer('customer_id').unsigned().notNullable().references('id').inTable('customers').onDelete('RESTRICT');
    table.integer('quotation_id').unsigned().nullable().references('id').inTable('sales_quotations').onDelete('SET NULL');
    table.string('reference', 120).notNullable();
    table.date('order_date').notNullable();
    table.string('status', 50).notNullable().defaultTo('DRAFT');
    table.decimal('total_amount', 15, 2).notNullable().defaultTo(0);
    table.string('currency', 10).notNullable().defaultTo('USD');
    table.unique(['organization_id', 'reference']);
    table.index(['customer_id', 'status']);
  });

  await createEnterpriseTable('sales_order_lines', (table) => {
    table.integer('sales_order_id').unsigned().notNullable().references('id').inTable('sales_orders').onDelete('CASCADE');
    table.bigInteger('product_id').unsigned().notNullable().references('id').inTable('products').onDelete('RESTRICT');
    table.decimal('quantity', 14, 3).notNullable();
    table.decimal('reserved_quantity', 14, 3).notNullable().defaultTo(0);
    table.decimal('delivered_quantity', 14, 3).notNullable().defaultTo(0);
    table.decimal('unit_price', 15, 2).notNullable();
    table.decimal('line_total', 15, 2).notNullable().defaultTo(0);
    table.index(['sales_order_id']);
    table.index(['product_id']);
  });

  await createEnterpriseTable('sales_deliveries', (table) => {
    table.integer('sales_order_id').unsigned().notNullable().references('id').inTable('sales_orders').onDelete('CASCADE');
    table.integer('warehouse_id').unsigned().nullable().references('id').inTable('warehouses').onDelete('SET NULL');
    table.string('reference', 120).notNullable();
    table.date('delivery_date').nullable();
    table.string('status', 50).notNullable().defaultTo('PREPARING');
    table.unique(['organization_id', 'reference']);
    table.index(['sales_order_id', 'status']);
  });

  await createEnterpriseTable('sales_delivery_lines', (table) => {
    table.integer('delivery_id').unsigned().notNullable().references('id').inTable('sales_deliveries').onDelete('CASCADE');
    table.bigInteger('product_id').unsigned().notNullable().references('id').inTable('products').onDelete('RESTRICT');
    table.integer('lot_id').unsigned().nullable().references('id').inTable('product_lots').onDelete('SET NULL');
    table.decimal('quantity', 14, 3).notNullable();
    table.index(['delivery_id']);
  });

  await createEnterpriseTable('sales_returns', (table) => {
    table.integer('customer_id').unsigned().notNullable().references('id').inTable('customers').onDelete('RESTRICT');
    table.integer('sales_order_id').unsigned().nullable().references('id').inTable('sales_orders').onDelete('SET NULL');
    table.string('reference', 120).notNullable();
    table.date('return_date').notNullable();
    table.string('status', 50).notNullable().defaultTo('DRAFT');
    table.text('reason').nullable();
    table.unique(['organization_id', 'reference']);
  });

  await createEnterpriseTable('sales_return_lines', (table) => {
    table.integer('return_id').unsigned().notNullable().references('id').inTable('sales_returns').onDelete('CASCADE');
    table.bigInteger('product_id').unsigned().notNullable().references('id').inTable('products').onDelete('RESTRICT');
    table.decimal('quantity', 14, 3).notNullable();
    table.index(['return_id']);
  });

  await createEnterpriseTable('payment_terms', (table) => {
    table.string('code', 80).notNullable();
    table.string('name', 255).notNullable();
    table.integer('due_days').unsigned().notNullable().defaultTo(0);
    table.unique(['organization_id', 'code']);
  });

  await createEnterpriseTable('sales_invoices', (table) => {
    table.integer('customer_id').unsigned().notNullable().references('id').inTable('customers').onDelete('RESTRICT');
    table.integer('sales_order_id').unsigned().nullable().references('id').inTable('sales_orders').onDelete('SET NULL');
    table.integer('payment_term_id').unsigned().nullable().references('id').inTable('payment_terms').onDelete('SET NULL');
    table.string('reference', 120).notNullable();
    table.date('invoice_date').notNullable();
    table.date('due_date').nullable();
    table.string('status', 50).notNullable().defaultTo('DRAFT');
    table.decimal('total_amount', 15, 2).notNullable().defaultTo(0);
    table.string('currency', 10).notNullable().defaultTo('USD');
    table.text('notes').nullable();
    table.unique(['organization_id', 'reference']);
    table.index(['customer_id', 'status']);
  });

  await createEnterpriseTable('purchase_invoices', (table) => {
    table.bigInteger('supplier_id').unsigned().notNullable().references('id').inTable('suppliers').onDelete('RESTRICT');
    table.bigInteger('purchase_id').unsigned().nullable().references('id').inTable('purchases').onDelete('SET NULL');
    table.integer('payment_term_id').unsigned().nullable().references('id').inTable('payment_terms').onDelete('SET NULL');
    table.string('reference', 120).notNullable();
    table.date('invoice_date').notNullable();
    table.date('due_date').nullable();
    table.string('status', 50).notNullable().defaultTo('DRAFT');
    table.decimal('total_amount', 15, 2).notNullable().defaultTo(0);
    table.string('currency', 10).notNullable().defaultTo('USD');
    table.unique(['organization_id', 'reference']);
    table.index(['supplier_id', 'status']);
  });

  await createEnterpriseTable('invoice_lines', (table) => {
    table.string('invoice_type', 30).notNullable();
    table.integer('invoice_id').unsigned().notNullable();
    table.bigInteger('product_id').unsigned().nullable().references('id').inTable('products').onDelete('SET NULL');
    table.text('description').notNullable();
    table.decimal('quantity', 14, 3).notNullable().defaultTo(1);
    table.decimal('unit_price', 15, 2).notNullable();
    table.decimal('line_total', 15, 2).notNullable().defaultTo(0);
    table.index(['invoice_type', 'invoice_id']);
  });

  await createEnterpriseTable('invoice_taxes', (table) => {
    table.string('invoice_type', 30).notNullable();
    table.integer('invoice_id').unsigned().notNullable();
    table.string('tax_code', 80).notNullable();
    table.decimal('rate', 8, 4).notNullable().defaultTo(0);
    table.decimal('amount', 15, 2).notNullable().defaultTo(0);
    table.index(['invoice_type', 'invoice_id']);
  });

  await createEnterpriseTable('payment_schedules', (table) => {
    table.string('invoice_type', 30).notNullable();
    table.integer('invoice_id').unsigned().notNullable();
    table.date('due_date').notNullable();
    table.decimal('amount', 15, 2).notNullable();
    table.string('status', 50).notNullable().defaultTo('PENDING');
    table.index(['invoice_type', 'invoice_id']);
  });

  await createEnterpriseTable('sales_credit_notes', (table) => {
    table.integer('customer_id').unsigned().notNullable().references('id').inTable('customers').onDelete('RESTRICT');
    table.integer('sales_invoice_id').unsigned().nullable().references('id').inTable('sales_invoices').onDelete('SET NULL');
    table.string('reference', 120).notNullable();
    table.date('credit_note_date').notNullable();
    table.decimal('amount', 15, 2).notNullable().defaultTo(0);
    table.string('status', 50).notNullable().defaultTo('DRAFT');
    table.text('reason').nullable();
    table.unique(['organization_id', 'reference']);
  });

  await createEnterpriseTable('cash_registers', (table) => {
    table.string('code', 80).notNullable();
    table.string('name', 255).notNullable();
    table.string('currency', 10).notNullable().defaultTo('USD');
    table.string('status', 50).notNullable().defaultTo('ACTIVE');
    table.unique(['organization_id', 'code']);
  });

  await createEnterpriseTable('cash_sessions', (table) => {
    table.integer('cash_register_id').unsigned().notNullable().references('id').inTable('cash_registers').onDelete('CASCADE');
    table.bigInteger('opened_by').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL');
    table.bigInteger('closed_by').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL');
    table.timestamp('opened_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('closed_at', { useTz: true }).nullable();
    table.decimal('opening_amount', 15, 2).notNullable().defaultTo(0);
    table.decimal('closing_amount', 15, 2).nullable();
    table.string('status', 50).notNullable().defaultTo('OPEN');
    table.index(['cash_register_id', 'status']);
  });

  await createEnterpriseTable('cash_movements', (table) => {
    table.integer('cash_session_id').unsigned().notNullable().references('id').inTable('cash_sessions').onDelete('CASCADE');
    table.string('movement_type', 50).notNullable();
    table.decimal('amount', 15, 2).notNullable();
    table.string('reference_type', 100).nullable();
    table.bigInteger('reference_id').unsigned().nullable();
    table.text('reason').nullable();
    table.index(['cash_session_id', 'movement_type']);
  });

  await createEnterpriseTable('cash_counts', (table) => {
    table.integer('cash_session_id').unsigned().notNullable().references('id').inTable('cash_sessions').onDelete('CASCADE');
    table.decimal('expected_amount', 15, 2).notNullable().defaultTo(0);
    table.decimal('counted_amount', 15, 2).notNullable().defaultTo(0);
    table.decimal('variance_amount', 15, 2).notNullable().defaultTo(0);
    jsonField(table, knex, 'denominations');
  });

  await createEnterpriseTable('cash_closings', (table) => {
    table.integer('cash_session_id').unsigned().notNullable().references('id').inTable('cash_sessions').onDelete('CASCADE');
    table.decimal('closed_amount', 15, 2).notNullable().defaultTo(0);
    table.string('status', 50).notNullable().defaultTo('PENDING_VALIDATION');
    table.text('notes').nullable();
  });

  await createEnterpriseTable('cash_reconciliations', (table) => {
    table.integer('cash_session_id').unsigned().notNullable().references('id').inTable('cash_sessions').onDelete('CASCADE');
    table.decimal('cash_amount', 15, 2).notNullable().defaultTo(0);
    table.decimal('system_amount', 15, 2).notNullable().defaultTo(0);
    table.decimal('variance_amount', 15, 2).notNullable().defaultTo(0);
    table.string('status', 50).notNullable().defaultTo('OPEN');
  });

  await createEnterpriseTable('fiscal_years', (table) => {
    table.string('code', 80).notNullable();
    table.date('start_date').notNullable();
    table.date('end_date').notNullable();
    table.string('status', 50).notNullable().defaultTo('OPEN');
    table.unique(['organization_id', 'code']);
  });

  await createEnterpriseTable('currencies', (table) => {
    table.string('code', 10).notNullable();
    table.string('name', 120).notNullable();
    table.integer('precision').unsigned().notNullable().defaultTo(2);
    table.boolean('is_base').notNullable().defaultTo(false);
    table.unique(['organization_id', 'code']);
  });

  await createEnterpriseTable('ledger_entries', (table) => {
    table.integer('account_id').unsigned().notNullable().references('id').inTable('accounting_accounts').onDelete('RESTRICT');
    table.integer('journal_entry_id').unsigned().nullable().references('id').inTable('accounting_entries').onDelete('SET NULL');
    table.date('entry_date').notNullable();
    table.decimal('debit', 15, 2).notNullable().defaultTo(0);
    table.decimal('credit', 15, 2).notNullable().defaultTo(0);
    table.string('source_module', 80).nullable();
    table.bigInteger('source_id').unsigned().nullable();
    table.index(['account_id', 'entry_date']);
  });

  await createEnterpriseTable('business_rules', (table) => {
    table.string('code', 120).notNullable();
    table.string('module', 80).notNullable();
    table.string('rule_type', 80).notNullable();
    table.string('status', 50).notNullable().defaultTo('ACTIVE');
    jsonField(table, knex, 'conditions');
    jsonField(table, knex, 'actions');
    table.unique(['organization_id', 'code']);
    table.index(['module', 'rule_type']);
  });

  await createEnterpriseTable('rule_evaluations', (table) => {
    table.integer('rule_id').unsigned().notNullable().references('id').inTable('business_rules').onDelete('CASCADE');
    table.string('entity_type', 100).notNullable();
    table.bigInteger('entity_id').unsigned().nullable();
    table.string('result', 50).notNullable();
    jsonField(table, knex, 'input_snapshot');
    jsonField(table, knex, 'output_snapshot');
  });

  await createEnterpriseTable('cycle_counts', (table) => {
    table.integer('warehouse_id').unsigned().notNullable().references('id').inTable('warehouses').onDelete('CASCADE');
    table.date('count_date').notNullable();
    table.string('status', 50).notNullable().defaultTo('DRAFT');
  });

  await createEnterpriseTable('stock_reservations', (table) => {
    table.integer('warehouse_id').unsigned().notNullable().references('id').inTable('warehouses').onDelete('CASCADE');
    table.bigInteger('product_id').unsigned().notNullable().references('id').inTable('products').onDelete('RESTRICT');
    table.integer('lot_id').unsigned().nullable().references('id').inTable('product_lots').onDelete('SET NULL');
    table.string('source_type', 100).notNullable();
    table.bigInteger('source_id').unsigned().notNullable();
    table.decimal('quantity', 14, 3).notNullable();
    table.string('status', 50).notNullable().defaultTo('RESERVED');
    table.index(['source_type', 'source_id']);
  });

  await createEnterpriseTable('quality_controls', (table) => {
    table.bigInteger('product_id').unsigned().notNullable().references('id').inTable('products').onDelete('RESTRICT');
    table.integer('lot_id').unsigned().nullable().references('id').inTable('product_lots').onDelete('SET NULL');
    table.string('control_type', 100).notNullable();
    table.string('status', 50).notNullable().defaultTo('PENDING');
    jsonField(table, knex, 'results');
  });

  await createEnterpriseTable('quarantine_stocks', (table) => {
    table.integer('warehouse_id').unsigned().notNullable().references('id').inTable('warehouses').onDelete('CASCADE');
    table.bigInteger('product_id').unsigned().notNullable().references('id').inTable('products').onDelete('RESTRICT');
    table.integer('lot_id').unsigned().nullable().references('id').inTable('product_lots').onDelete('SET NULL');
    table.decimal('quantity', 14, 3).notNullable();
    table.string('reason', 255).notNullable();
    table.string('status', 50).notNullable().defaultTo('QUARANTINED');
  });

  await createEnterpriseTable('serialized_items', (table) => {
    table.bigInteger('product_id').unsigned().notNullable().references('id').inTable('products').onDelete('RESTRICT');
    table.string('serial_number', 180).notNullable();
    table.string('status', 50).notNullable().defaultTo('AVAILABLE');
    table.unique(['organization_id', 'serial_number']);
  });

  await createEnterpriseTable('asset_tracking', (table) => {
    table.string('asset_code', 120).notNullable();
    table.bigInteger('product_id').unsigned().nullable().references('id').inTable('products').onDelete('SET NULL');
    table.bigInteger('assigned_to').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL');
    table.string('status', 50).notNullable().defaultTo('ACTIVE');
    table.unique(['organization_id', 'asset_code']);
  });

  await createEnterpriseTable('patients', (table) => {
    table.string('patient_code', 120).notNullable();
    table.string('full_name', 255).notNullable();
    table.date('birth_date').nullable();
    table.string('gender', 30).nullable();
    table.unique(['organization_id', 'patient_code']);
  });

  await createEnterpriseTable('prescriptions', (table) => {
    table.integer('patient_id').unsigned().notNullable().references('id').inTable('patients').onDelete('CASCADE');
    table.string('reference', 120).notNullable();
    table.date('prescribed_at').notNullable();
    table.string('status', 50).notNullable().defaultTo('OPEN');
    table.unique(['organization_id', 'reference']);
  });

  await createEnterpriseTable('prescription_lines', (table) => {
    table.integer('prescription_id').unsigned().notNullable().references('id').inTable('prescriptions').onDelete('CASCADE');
    table.bigInteger('product_id').unsigned().notNullable().references('id').inTable('products').onDelete('RESTRICT');
    table.decimal('quantity', 14, 3).notNullable();
    table.text('instructions').nullable();
  });

  await createEnterpriseTable('dispensing', (table) => {
    table.integer('prescription_id').unsigned().nullable().references('id').inTable('prescriptions').onDelete('SET NULL');
    table.integer('patient_id').unsigned().nullable().references('id').inTable('patients').onDelete('SET NULL');
    table.date('dispensed_at').notNullable();
    table.string('status', 50).notNullable().defaultTo('DRAFT');
  });

  await createEnterpriseTable('dispensing_lines', (table) => {
    table.integer('dispensing_id').unsigned().notNullable().references('id').inTable('dispensing').onDelete('CASCADE');
    table.bigInteger('product_id').unsigned().notNullable().references('id').inTable('products').onDelete('RESTRICT');
    table.integer('lot_id').unsigned().nullable().references('id').inTable('product_lots').onDelete('SET NULL');
    table.decimal('quantity', 14, 3).notNullable();
  });

  await createEnterpriseTable('vaccines', (table) => {
    table.bigInteger('product_id').unsigned().notNullable().references('id').inTable('products').onDelete('CASCADE');
    table.string('vaccine_type', 120).nullable();
    table.string('schedule_code', 120).nullable();
  });

  await createEnterpriseTable('cold_chain_monitoring', (table) => {
    table.integer('warehouse_id').unsigned().nullable().references('id').inTable('warehouses').onDelete('SET NULL');
    table.bigInteger('product_id').unsigned().nullable().references('id').inTable('products').onDelete('SET NULL');
    table.integer('lot_id').unsigned().nullable().references('id').inTable('product_lots').onDelete('SET NULL');
    table.decimal('temperature', 6, 2).notNullable();
    table.timestamp('measured_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.string('status', 50).notNullable().defaultTo('OK');
  });

  await createEnterpriseTable('controlled_substances', (table) => {
    table.bigInteger('product_id').unsigned().notNullable().references('id').inTable('products').onDelete('CASCADE');
    table.string('control_class', 120).notNullable();
    table.string('license_reference', 180).nullable();
    table.string('status', 50).notNullable().defaultTo('ACTIVE');
  });

  await createEnterpriseTable('framework_contracts', (table) => {
    table.bigInteger('supplier_id').unsigned().notNullable().references('id').inTable('suppliers').onDelete('CASCADE');
    table.string('reference', 150).notNullable();
    table.date('start_date').nullable();
    table.date('end_date').nullable();
    table.decimal('ceiling_amount', 15, 2).notNullable().defaultTo(0);
    table.string('status', 50).notNullable().defaultTo('ACTIVE');
    table.unique(['organization_id', 'reference']);
  });

  await createEnterpriseTable('vendor_evaluations', (table) => {
    table.bigInteger('supplier_id').unsigned().notNullable().references('id').inTable('suppliers').onDelete('CASCADE');
    table.date('evaluated_at').notNullable();
    table.decimal('score', 8, 2).notNullable().defaultTo(0);
    jsonField(table, knex, 'criteria');
  });

  await createEnterpriseTable('supplier_scorecards', (table) => {
    table.bigInteger('supplier_id').unsigned().notNullable().references('id').inTable('suppliers').onDelete('CASCADE');
    table.string('period', 30).notNullable();
    table.decimal('overall_score', 8, 2).notNullable().defaultTo(0);
    jsonField(table, knex, 'metrics');
  });

  await createEnterpriseTable('purchase_plans', (table) => {
    table.integer('program_id').unsigned().nullable().references('id').inTable('programs').onDelete('SET NULL');
    table.string('reference', 150).notNullable();
    table.string('status', 50).notNullable().defaultTo('DRAFT');
    table.unique(['organization_id', 'reference']);
  });

  await createEnterpriseTable('purchase_plan_lines', (table) => {
    table.integer('purchase_plan_id').unsigned().notNullable().references('id').inTable('purchase_plans').onDelete('CASCADE');
    table.bigInteger('product_id').unsigned().nullable().references('id').inTable('products').onDelete('SET NULL');
    table.decimal('quantity', 14, 3).notNullable().defaultTo(0);
    table.decimal('estimated_amount', 15, 2).notNullable().defaultTo(0);
  });

  await createEnterpriseTable('forecasts', (table) => {
    table.integer('program_id').unsigned().nullable().references('id').inTable('programs').onDelete('SET NULL');
    table.bigInteger('product_id').unsigned().nullable().references('id').inTable('products').onDelete('SET NULL');
    table.string('period', 30).notNullable();
    table.decimal('forecast_quantity', 14, 3).notNullable().defaultTo(0);
  });

  await createEnterpriseTable('tenders', (table) => {
    table.string('reference', 150).notNullable();
    table.string('title', 255).notNullable();
    table.date('launch_date').nullable();
    table.date('closing_date').nullable();
    table.string('status', 50).notNullable().defaultTo('DRAFT');
    table.unique(['organization_id', 'reference']);
  });

  await createEnterpriseTable('compliance_policies', (table) => {
    table.string('code', 120).notNullable();
    table.string('title', 255).notNullable();
    table.string('status', 50).notNullable().defaultTo('ACTIVE');
    table.unique(['organization_id', 'code']);
  });

  await createEnterpriseTable('compliance_controls', (table) => {
    table.integer('policy_id').unsigned().nullable().references('id').inTable('compliance_policies').onDelete('SET NULL');
    table.string('code', 120).notNullable();
    table.string('title', 255).notNullable();
    table.string('frequency', 80).nullable();
    table.string('status', 50).notNullable().defaultTo('ACTIVE');
  });

  await createEnterpriseTable('compliance_findings', (table) => {
    table.integer('control_id').unsigned().nullable().references('id').inTable('compliance_controls').onDelete('SET NULL');
    table.string('reference', 150).notNullable();
    table.string('severity', 50).notNullable().defaultTo('MEDIUM');
    table.string('status', 50).notNullable().defaultTo('OPEN');
    table.text('description').nullable();
    table.unique(['organization_id', 'reference']);
  });

  await createEnterpriseTable('compliance_recommendations', (table) => {
    table.integer('finding_id').unsigned().notNullable().references('id').inTable('compliance_findings').onDelete('CASCADE');
    table.text('recommendation').notNullable();
    table.string('status', 50).notNullable().defaultTo('OPEN');
  });

  await createEnterpriseTable('compliance_evidence', (table) => {
    table.integer('finding_id').unsigned().nullable().references('id').inTable('compliance_findings').onDelete('CASCADE');
    table.integer('document_id').unsigned().nullable().references('id').inTable('documents').onDelete('SET NULL');
    table.string('title', 255).notNullable();
    table.text('notes').nullable();
  });

  await createEnterpriseTable('risk_register', (table) => {
    table.string('reference', 150).notNullable();
    table.string('title', 255).notNullable();
    table.string('risk_level', 50).notNullable().defaultTo('MEDIUM');
    table.string('status', 50).notNullable().defaultTo('OPEN');
    table.text('mitigation').nullable();
    table.unique(['organization_id', 'reference']);
  });

  await createEnterpriseTable('analytics_dashboards', (table) => {
    table.string('code', 120).notNullable();
    table.string('name', 255).notNullable();
    table.string('audience', 80).notNullable();
    jsonField(table, knex, 'layout');
    table.unique(['organization_id', 'code']);
  });

  await createEnterpriseTable('analytics_widgets', (table) => {
    table.integer('dashboard_id').unsigned().notNullable().references('id').inTable('analytics_dashboards').onDelete('CASCADE');
    table.string('code', 120).notNullable();
    table.string('widget_type', 80).notNullable();
    jsonField(table, knex, 'configuration');
    table.index(['dashboard_id']);
  });

  for (const table of createdTables) {
    await enableRls(knex, table);
  }
};

exports.down = async function down(knex) {
  const tables = [
    'analytics_widgets',
    'analytics_dashboards',
    'risk_register',
    'compliance_evidence',
    'compliance_recommendations',
    'compliance_findings',
    'compliance_controls',
    'compliance_policies',
    'tenders',
    'forecasts',
    'purchase_plan_lines',
    'purchase_plans',
    'supplier_scorecards',
    'vendor_evaluations',
    'framework_contracts',
    'controlled_substances',
    'cold_chain_monitoring',
    'vaccines',
    'dispensing_lines',
    'dispensing',
    'prescription_lines',
    'prescriptions',
    'patients',
    'asset_tracking',
    'serialized_items',
    'quarantine_stocks',
    'quality_controls',
    'stock_reservations',
    'cycle_counts',
    'rule_evaluations',
    'business_rules',
    'ledger_entries',
    'currencies',
    'fiscal_years',
    'cash_reconciliations',
    'cash_closings',
    'cash_counts',
    'cash_movements',
    'cash_sessions',
    'cash_registers',
    'sales_credit_notes',
    'payment_schedules',
    'invoice_taxes',
    'invoice_lines',
    'purchase_invoices',
    'sales_invoices',
    'payment_terms',
    'sales_return_lines',
    'sales_returns',
    'sales_delivery_lines',
    'sales_deliveries',
    'sales_order_lines',
    'sales_orders',
    'sales_quotation_lines',
    'sales_quotations',
    'price_list_items',
    'price_lists',
    'customer_contacts',
    'customers',
    'customer_groups'
  ];

  for (const table of tables) {
    await knex.schema.dropTableIfExists(table);
  }
};
