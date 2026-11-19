/**
 * Migration - 202604070001_add_remaining_saas_modules.js
 * Ajoute les 13 modules SaaS restants : Projects amélioré, Budgets, Warehouse Transfers, etc.
 */

exports.up = async function(knex) {
  // Fonction utilitaire pour créer une table si elle n'existe pas
  async function createTableIfMissing(tableName, callback) {
    const exists = await knex.schema.hasTable(tableName);
    if (!exists) {
      await knex.schema.createTable(tableName, callback);
    }
  }

  // ============= PROJECTS AMÉLIORÉ - Phases et étapes =============
  const hasStatus = await knex.schema.hasColumn('projects', 'status');
  const hasStartDate = await knex.schema.hasColumn('projects', 'start_date');
  const hasEndDate = await knex.schema.hasColumn('projects', 'end_date');
  const hasDescription = await knex.schema.hasColumn('projects', 'description');
  const hasBudgetId = await knex.schema.hasColumn('projects', 'budget_id');

  await knex.schema.alterTable('projects', (table) => {
    if (!hasStatus) {
      table.string('status', 50).defaultTo('ACTIVE');
    }
    if (!hasStartDate) {
      table.date('start_date').nullable();
    }
    if (!hasEndDate) {
      table.date('end_date').nullable();
    }
    if (!hasDescription) {
      table.text('description').nullable();
    }
    if (!hasBudgetId) {
      table.integer('budget_id').nullable();
    }
  });

  // ============= BUDGETS (MODULE 2) =============
  await createTableIfMissing('budgets', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.integer('project_id').unsigned().nullable();
    table.foreign('project_id').references('id').inTable('projects').onDelete('SET NULL');
    table.string('name', 255).notNullable();
    table.text('description').nullable();
    table.decimal('total_amount', 15, 2).notNullable();
    table.decimal('spent_amount', 15, 2).defaultTo(0);
    table.decimal('remaining_amount', 15, 2).notNullable();
    table.date('start_date').notNullable();
    table.date('end_date').notNullable();
    table.enum('status', ['DRAFT', 'ACTIVE', 'EXHAUSTED', 'CLOSED']).defaultTo('DRAFT');
    table.integer('created_by').notNullable();
    table.foreign('created_by').references('id').inTable('users').onDelete('RESTRICT');
    table.timestamps(true, true);

    table.index(['organization_id', 'status']);
    table.index(['project_id']);
  });

  // ============= WAREHOUSE TRANSFERS (MODULE 3) =============
  await createTableIfMissing('warehouse_transfers', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.integer('from_warehouse_id').unsigned().notNullable();
    table.foreign('from_warehouse_id').references('id').inTable('warehouses').onDelete('RESTRICT');
    table.integer('to_warehouse_id').unsigned().notNullable();
    table.foreign('to_warehouse_id').references('id').inTable('warehouses').onDelete('RESTRICT');
    table.date('transfer_date').notNullable();
    table.enum('status', ['PENDING', 'IN_TRANSIT', 'RECEIVED', 'CANCELLED']).defaultTo('PENDING');
    table.text('notes').nullable();
    table.integer('created_by').notNullable();
    table.foreign('created_by').references('id').inTable('users').onDelete('RESTRICT');
    table.timestamps(true, true);

    table.index(['organization_id', 'status']);
    table.index(['from_warehouse_id', 'to_warehouse_id']);
  });

  // ============= WAREHOUSE TRANSFER ITEMS =============
  await createTableIfMissing('warehouse_transfer_items', (table) => {
    table.increments('id').primary();
    table.integer('transfer_id').unsigned().notNullable();
    table.foreign('transfer_id').references('id').inTable('warehouse_transfers').onDelete('CASCADE');
    table.integer('product_id').unsigned().notNullable();
    table.foreign('product_id').references('id').inTable('products').onDelete('RESTRICT');
    table.integer('quantity').notNullable();
    table.integer('received_quantity').defaultTo(0);
    table.text('notes').nullable();

    table.index(['transfer_id']);
    table.index(['product_id']);
  });

  // ============= STOCK DISPOSAL (MODULE 4) =============
  await createTableIfMissing('stock_disposals', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.integer('product_id').unsigned().notNullable();
    table.foreign('product_id').references('id').inTable('products').onDelete('RESTRICT');
    table.integer('quantity').notNullable();
    table.enum('reason', ['DAMAGE', 'EXPIRY', 'OBSOLETE', 'ADJUSTMENT', 'OTHER']).notNullable();
    table.date('disposal_date').notNullable();
    table.text('notes').nullable();
    table.enum('status', ['PENDING', 'APPROVED', 'COMPLETED']).defaultTo('PENDING');
    table.integer('created_by').notNullable();
    table.foreign('created_by').references('id').inTable('users').onDelete('RESTRICT');
    table.integer('approved_by').nullable();
    table.foreign('approved_by').references('id').inTable('users').onDelete('SET NULL');
    table.timestamps(true, true);

    table.index(['organization_id', 'status']);
    table.index(['product_id']);
  });

  // ============= INTERNAL TRANSFERS (MODULE 5) =============
  await createTableIfMissing('internal_transfers', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.string('reference', 100).notNullable();
    table.integer('from_user_id').notNullable();
    table.foreign('from_user_id').references('id').inTable('users').onDelete('RESTRICT');
    table.integer('to_user_id').notNullable();
    table.foreign('to_user_id').references('id').inTable('users').onDelete('RESTRICT');
    table.decimal('amount', 15, 2).notNullable();
    table.text('reason').nullable();
    table.enum('status', ['PENDING', 'COMPLETED', 'REJECTED']).defaultTo('PENDING');
    table.timestamp('completed_at').nullable();
    table.integer('approved_by').nullable();
    table.foreign('approved_by').references('id').inTable('users').onDelete('SET NULL');
    table.timestamps(true, true);

    table.index(['organization_id', 'status']);
    table.index(['from_user_id', 'to_user_id']);
  });

  // ============= AUDIT LOGS (MODULE 7) =============
  await createTableIfMissing('audit_logs', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.integer('user_id').unsigned().notNullable();
    table.foreign('user_id').references('id').inTable('users').onDelete('RESTRICT');
    table.string('action', 100).notNullable();
    table.string('entity_type', 100).notNullable();
    table.integer('entity_id').notNullable();
    table.jsonb('changes').nullable();
    table.string('ip_address', 50).nullable();
    table.string('user_agent').nullable();
    table.timestamp('timestamp').notNullable();

    table.index(['organization_id', 'timestamp']);
    table.index(['entity_type', 'entity_id']);
    table.index(['user_id']);
  });

  // ============= REPORTS (MODULE 8) =============
  await createTableIfMissing('reports', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.string('name', 255).notNullable();
    table.string('type', 100).notNullable();
    table.enum('format', ['PDF', 'EXCEL', 'JSON']).defaultTo('PDF');
    table.jsonb('filters').nullable();
    table.jsonb('config').nullable();
    table.timestamp('generated_at').nullable();
    table.string('file_path').nullable();
    table.integer('created_by').notNullable();
    table.foreign('created_by').references('id').inTable('users').onDelete('RESTRICT');
    table.timestamps(true, true);

    table.index(['organization_id', 'type']);
    table.index(['generated_at']);
  });

  // ============= API KEYS (MODULE 9) =============
  await createTableIfMissing('api_keys', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.integer('user_id').unsigned().notNullable();
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.string('name', 255).notNullable();
    table.string('key', 255).notNullable().unique();
    table.text('description').nullable();
    table.jsonb('permissions').defaultTo('{}');
    table.integer('rate_limit').defaultTo(1000);
    table.boolean('is_active').defaultTo(true);
    table.timestamp('last_used_at').nullable();
    table.timestamp('expires_at').nullable();
    table.timestamps(true, true);

    table.index(['organization_id']);
    table.index(['key']);
  });

  // ============= WEBHOOKS (MODULE 10) =============
  await createTableIfMissing('webhooks', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.string('url', 500).notNullable();
    table.jsonb('events').notNullable();
    table.string('secret', 255).notNullable();
    table.boolean('is_active').defaultTo(true);
    table.integer('retry_count').defaultTo(3);
    table.timestamp('last_triggered_at').nullable();
    table.integer('created_by').notNullable();
    table.foreign('created_by').references('id').inTable('users').onDelete('RESTRICT');
    table.timestamps(true, true);

    table.index(['organization_id', 'is_active']);
  });

  // ============= WEBHOOK LOGS =============
  await createTableIfMissing('webhook_logs', (table) => {
    table.increments('id').primary();
    table.integer('webhook_id').unsigned().notNullable();
    table.foreign('webhook_id').references('id').inTable('webhooks').onDelete('CASCADE');
    table.string('event_type', 100).notNullable();
    table.integer('response_code').nullable();
    table.text('response_body').nullable();
    table.boolean('success').defaultTo(false);
    table.timestamp('triggered_at').notNullable();

    table.index(['webhook_id']);
  });

  // ============= INTEGRATIONS (MODULE 11) =============
  await createTableIfMissing('integrations', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.string('name', 100).notNullable();
    table.string('type', 100).notNullable();
    table.jsonb('config').notNullable();
    table.boolean('is_active').defaultTo(true);
    table.timestamp('last_sync_at').nullable();
    table.integer('created_by').notNullable();
    table.foreign('created_by').references('id').inTable('users').onDelete('RESTRICT');
    table.timestamps(true, true);

    table.index(['organization_id', 'type']);
  });

  // ============= SEARCH INDICES (MODULE 12) =============
  await createTableIfMissing('search_indices', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.string('entity_type', 100).notNullable();
    table.integer('entity_id').notNullable();
    table.text('content').notNullable();
    table.jsonb('metadata').nullable();
    table.timestamp('indexed_at').notNullable();

    table.index(['organization_id', 'entity_type']);
    // Note: Full-text search index would be added separately with raw SQL if needed
    // table.index(['content'], 'search_content_idx', 'GIN');
  });

  // ============= DATA EXPORTS (MODULE 13) =============
  await createTableIfMissing('data_exports', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.string('name', 255).notNullable();
    table.enum('type', ['PURCHASES', 'PAYMENTS', 'STOCK', 'SUPPLIERS', 'PRODUCTS']).notNullable();
    table.enum('format', ['CSV', 'EXCEL', 'JSON']).defaultTo('CSV');
    table.jsonb('filters').nullable();
    table.enum('status', ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED']).defaultTo('PENDING');
    table.string('file_path').nullable();
    table.bigInteger('file_size').nullable();
    table.integer('created_by').notNullable();
    table.foreign('created_by').references('id').inTable('users').onDelete('RESTRICT');
    table.timestamp('completed_at').nullable();
    table.timestamps(true, true);

    table.index(['organization_id', 'status']);
    table.index(['type']);
  });

  // ============= PERFORMANCE METRICS (MODULE 14) =============
  await createTableIfMissing('performance_metrics', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.string('metric_name', 100).notNullable();
    table.decimal('value', 15, 4).notNullable();
    table.string('unit', 50).notNullable();
    table.jsonb('metadata').nullable();
    table.timestamp('recorded_at').notNullable();

    table.index(['organization_id', 'metric_name']);
    table.index(['recorded_at']);
  });
};

/**
 * @param {import('knex').Knex} knex
 */
exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('performance_metrics');
  await knex.schema.dropTableIfExists('data_exports');
  await knex.schema.dropTableIfExists('search_indices');
  await knex.schema.dropTableIfExists('integrations');
  await knex.schema.dropTableIfExists('webhook_logs');
  await knex.schema.dropTableIfExists('webhooks');
  await knex.schema.dropTableIfExists('api_keys');
  await knex.schema.dropTableIfExists('reports');
  await knex.schema.dropTableIfExists('audit_logs');
  await knex.schema.dropTableIfExists('internal_transfers');
  await knex.schema.dropTableIfExists('stock_disposals');
  await knex.schema.dropTableIfExists('warehouse_transfer_items');
  await knex.schema.dropTableIfExists('warehouse_transfers');
  await knex.schema.dropTableIfExists('budgets');

  await knex.schema.alterTable('projects', (table) => {
    table.dropColumn('status');
    table.dropColumn('start_date');
    table.dropColumn('end_date');
    table.dropColumn('description');
    table.dropColumn('budget_id');
  });
};