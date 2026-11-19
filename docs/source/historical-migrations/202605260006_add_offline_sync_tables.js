exports.up = async function up(knex) {
  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);
  const jsonType = isPostgres ? 'jsonb' : 'json';

  const hasDeviceRegistry = await knex.schema.hasTable('device_registry');
  if (!hasDeviceRegistry) {
    await knex.schema.createTable('device_registry', (table) => {
      if (isPostgres) {
        table.uuid('id').primary();
        table.uuid('tenant_id').notNullable();
      } else {
        table.string('id', 36).primary();
        table.string('tenant_id', 36).notNullable();
      }
      table.integer('organization_id').unsigned().notNullable();
      table.string('platform', 100).notNullable();
      table.string('app_version', 50).notNullable();
      table.timestamp('last_seen_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
      table.timestamp('last_sync_at', { useTz: true }).nullable();
      table.timestamps(true, true);
      table.index(['tenant_id', 'organization_id', 'last_seen_at']);
    });
  }

  const hasSyncQueue = await knex.schema.hasTable('sync_queue');
  if (!hasSyncQueue) {
    await knex.schema.createTable('sync_queue', (table) => {
      table.bigIncrements('id').primary();
      if (isPostgres) {
        table.uuid('tenant_id').notNullable();
        table.uuid('device_id').notNullable();
      } else {
        table.string('tenant_id', 36).notNullable();
        table.string('device_id', 36).notNullable();
      }
      table.integer('organization_id').unsigned().notNullable();
      table.string('operation_id').notNullable();
      table.string('table_name').notNullable();
      table.string('operation', 10).notNullable();
      table[jsonType]('payload').notNullable().defaultTo(isPostgres ? '{}' : '{}');
      table.string('origin_node').notNullable();
      table.string('status', 20).notNullable().defaultTo('PENDING');
      table.integer('retry_count').unsigned().notNullable().defaultTo(0);
      table.text('last_error').nullable();
      table.timestamp('queued_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
      table.index(['tenant_id', 'organization_id', 'status', 'queued_at']);
      table.unique(['operation_id']);
    });
  }

  const hasSyncBatches = await knex.schema.hasTable('sync_batches');
  if (!hasSyncBatches) {
    await knex.schema.createTable('sync_batches', (table) => {
      if (isPostgres) {
        table.uuid('id').primary();
        table.uuid('tenant_id').notNullable();
        table.uuid('device_id').notNullable();
      } else {
        table.string('id', 36).primary();
        table.string('tenant_id', 36).notNullable();
        table.string('device_id', 36).notNullable();
      }
      table.integer('organization_id').unsigned().notNullable();
      table.string('client_version', 50).notNullable();
      table.string('payload_hash', 128).notNullable();
      table.string('status', 20).notNullable();
      table.integer('retry_count').unsigned().notNullable().defaultTo(0);
      table.timestamp('next_retry_at', { useTz: true }).nullable();
      table.text('last_error').nullable();
      table.timestamps(true, true);
      table.index(['tenant_id', 'organization_id', 'status', 'created_at']);
    });
  }

  const hasSyncConflicts = await knex.schema.hasTable('sync_conflicts');
  if (!hasSyncConflicts) {
    await knex.schema.createTable('sync_conflicts', (table) => {
      table.bigIncrements('id').primary();
      if (isPostgres) {
        table.uuid('tenant_id').notNullable();
      } else {
        table.string('tenant_id', 36).notNullable();
      }
      table.integer('organization_id').unsigned().notNullable();
      table.string('operation_id').notNullable();
      table.string('table_name').notNullable();
      table[jsonType]('local_payload').notNullable().defaultTo(isPostgres ? '{}' : '{}');
      table[jsonType]('server_payload').notNullable().defaultTo(isPostgres ? '{}' : '{}');
      table.string('status', 20).notNullable().defaultTo('OPEN');
      table.text('resolution').nullable();
      table.bigInteger('resolved_by').unsigned().nullable();
      table.timestamp('resolved_at', { useTz: true }).nullable();
      table.timestamps(true, true);
      table.index(['tenant_id', 'organization_id', 'status', 'created_at']);
      table.index(['operation_id']);
    });
  }

  const hasSyncHistory = await knex.schema.hasTable('sync_history');
  if (!hasSyncHistory) {
    await knex.schema.createTable('sync_history', (table) => {
      table.bigIncrements('id').primary();
      table.string('operation_id').notNullable().unique();
      table.string('table_name').notNullable();
      if (isPostgres) {
        table.specificType('operation', 'sync_operation').notNullable();
      } else {
        table.string('operation', 10).notNullable();
      }
      table[jsonType]('payload').notNullable().defaultTo(isPostgres ? '{}' : '{}');
      table.string('origin_node').notNullable();
      table.boolean('applied').notNullable().defaultTo(false);
      table.timestamp('last_attempt_at', { useTz: true }).nullable();
      table.timestamp('applied_at', { useTz: true }).nullable();
      table.text('conflict_note').nullable();
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
      table.index(['table_name', 'operation', 'applied', 'updated_at']);
    });
  }
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('sync_history');
  await knex.schema.dropTableIfExists('sync_conflicts');
  await knex.schema.dropTableIfExists('sync_batches');
  await knex.schema.dropTableIfExists('sync_queue');
  await knex.schema.dropTableIfExists('device_registry');
};
