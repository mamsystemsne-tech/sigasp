'use strict';

const PERMISSIONS = [
  ['offline:sync', 'Synchroniser les commandes hors ligne autorisées'],
  ['offline:devices:manage', 'Enregistrer et révoquer les appareils hors ligne'],
];

const TABLES = [
  'offline_devices',
  'offline_sync_batches',
  'offline_sync_operations',
  'offline_sync_outbox',
];

exports.up = async function up(knex) {
  await knex.schema.createTable('offline_devices', (table) => {
    table.uuid('id').primary();
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.uuid('user_id').notNullable();
    table.string('name', 120).notNullable();
    table.string('platform', 60).notNullable();
    table.string('client_version', 50).notNullable();
    table.bigInteger('last_client_sequence').notNullable().defaultTo(0);
    table.bigInteger('last_reserved_sequence').notNullable().defaultTo(0);
    table.uuid('created_by').nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('last_seen_at', { useTz: true }).nullable();
    table.timestamp('revoked_at', { useTz: true }).nullable();
    table.unique(['tenant_id', 'id'], 'offline_devices_tenant_id_id_unique');
    table.unique(['tenant_id', 'user_id', 'id'], 'offline_devices_tenant_user_id_unique');
    table.foreign(['tenant_id', 'user_id'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.check('last_client_sequence >= 0', [], 'offline_devices_sequence_nonnegative');
    table.check(
      'last_reserved_sequence >= last_client_sequence',
      [],
      'offline_devices_reserved_sequence_valid',
    );
    table.check(
      "btrim(name) <> '' AND btrim(platform) <> '' AND btrim(client_version) <> ''",
      [],
      'offline_devices_text_nonempty',
    );
    table.index(['tenant_id', 'user_id', 'revoked_at'], 'offline_devices_user_active_idx');
  });

  await knex.schema.createTable('offline_sync_batches', (table) => {
    table.uuid('id').primary();
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.uuid('device_id').notNullable();
    table.uuid('actor_user_id').notNullable();
    table.string('client_version', 50).notNullable();
    table.string('payload_hash', 64).notNullable();
    table.integer('operation_count').notNullable();
    table.string('status', 16).notNullable().defaultTo('processing');
    table.jsonb('response').nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('completed_at', { useTz: true }).nullable();
    table.unique(['tenant_id', 'id'], 'offline_sync_batches_tenant_id_id_unique');
    table.foreign(['tenant_id', 'device_id'])
      .references(['tenant_id', 'id']).inTable('offline_devices').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'actor_user_id'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.check("payload_hash ~ '^[0-9a-f]{64}$'", [], 'offline_sync_batches_hash_valid');
    table.check('operation_count BETWEEN 1 AND 100', [], 'offline_sync_batches_count_valid');
    table.check(
      "status IN ('processing', 'completed')",
      [],
      'offline_sync_batches_status_valid',
    );
    table.check(
      "(status = 'completed') = (response IS NOT NULL AND completed_at IS NOT NULL)",
      [],
      'offline_sync_batches_completion_valid',
    );
    table.index(['tenant_id', 'device_id', 'created_at'], 'offline_sync_batches_device_idx');
  });

  await knex.schema.createTable('offline_sync_operations', (table) => {
    table.uuid('id').primary();
    table.uuid('tenant_id').notNullable();
    table.uuid('device_id').notNullable();
    table.uuid('batch_id').notNullable();
    table.uuid('actor_user_id').notNullable();
    table.uuid('operation_id').notNullable();
    table.bigInteger('sequence').notNullable();
    table.string('command_type', 40).notNullable();
    table.string('payload_hash', 64).notNullable();
    table.jsonb('payload').notNullable();
    table.string('status', 16).notNullable().defaultTo('pending');
    table.jsonb('result').nullable();
    table.string('error_code', 80).nullable();
    table.uuid('claim_token').nullable();
    table.timestamp('lease_expires_at', { useTz: true }).nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('processed_at', { useTz: true }).nullable();
    table.unique(['tenant_id', 'id'], 'offline_sync_operations_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'operation_id'],
      'offline_sync_operations_tenant_operation_unique',
    );
    table.unique(
      ['tenant_id', 'device_id', 'sequence'],
      'offline_sync_operations_device_sequence_unique',
    );
    table.foreign(['tenant_id', 'device_id'])
      .references(['tenant_id', 'id']).inTable('offline_devices').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'batch_id'])
      .references(['tenant_id', 'id']).inTable('offline_sync_batches').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'actor_user_id'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.check('sequence > 0', [], 'offline_sync_operations_sequence_positive');
    table.check(
      "command_type IN ('stock.movement.record', 'procurement.request.create', 'finance.payment.create')",
      [],
      'offline_sync_operations_command_valid',
    );
    table.check("payload_hash ~ '^[0-9a-f]{64}$'", [], 'offline_sync_operations_hash_valid');
    table.check(
      "status IN ('pending', 'processing', 'applied', 'conflict', 'failed')",
      [],
      'offline_sync_operations_status_valid',
    );
    table.check(
      "(status IN ('applied', 'conflict', 'failed')) = (result IS NOT NULL AND processed_at IS NOT NULL)",
      [],
      'offline_sync_operations_result_valid',
    );
    table.index(
      ['tenant_id', 'device_id', 'status', 'sequence'],
      'offline_sync_operations_pending_idx',
    );
  });

  await knex.schema.createTable('offline_sync_outbox', (table) => {
    table.bigIncrements('id').primary();
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.uuid('device_id').notNullable();
    table.uuid('operation_id').notNullable();
    table.string('event_type', 40).notNullable();
    table.jsonb('payload').notNullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('acknowledged_at', { useTz: true }).nullable();
    table.unique(
      ['tenant_id', 'device_id', 'operation_id'],
      'offline_sync_outbox_device_operation_unique',
    );
    table.foreign(['tenant_id', 'device_id'])
      .references(['tenant_id', 'id']).inTable('offline_devices').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'operation_id'])
      .references(['tenant_id', 'operation_id'])
      .inTable('offline_sync_operations').onDelete('RESTRICT');
    table.check("btrim(event_type) <> ''", [], 'offline_sync_outbox_event_nonempty');
    table.index(
      ['tenant_id', 'device_id', 'acknowledged_at', 'id'],
      'offline_sync_outbox_pending_idx',
    );
  });

  await knex('permissions').insert(PERMISSIONS.map(([code, description]) => ({
    code,
    description,
  })));
  await knex('role_permissions').insert([
    ...PERMISSIONS.map(([permission]) => ({
      role_code: 'ORG_ADMIN',
      permission_code: permission,
    })),
    ...['STOCK_MANAGER', 'PROCUREMENT_MANAGER', 'FINANCE_MANAGER'].map((roleCode) => ({
      role_code: roleCode,
      permission_code: 'offline:sync',
    })),
  ]);

  for (const tableName of TABLES) {
    await knex.raw('ALTER TABLE ?? ENABLE ROW LEVEL SECURITY', [tableName]);
    await knex.raw('ALTER TABLE ?? FORCE ROW LEVEL SECURITY', [tableName]);
    await knex.raw(
      "CREATE POLICY ?? ON ?? USING (tenant_id::text = current_setting('app.tenant_id', true)) WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true))",
      [`${tableName}_tenant_isolation`, tableName],
    );
  }
};

exports.down = async function down(knex) {
  for (const tableName of [...TABLES].reverse()) await knex.schema.dropTableIfExists(tableName);
  await knex('role_permissions')
    .whereIn('permission_code', PERMISSIONS.map(([permission]) => permission))
    .del();
  await knex('permissions')
    .whereIn('code', PERMISSIONS.map(([permission]) => permission))
    .del();
};
