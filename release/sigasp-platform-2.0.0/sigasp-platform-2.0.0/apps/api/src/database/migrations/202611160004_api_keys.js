'use strict';

exports.up = async function up(knex) {
  await knex.schema.createTable('api_keys', (table) => {
    table.uuid('tenant_id').notNullable();
    table.uuid('id').notNullable();
    table.uuid('user_id').notNullable();
    table.string('name', 80).notNullable();
    table.string('key_hash', 64).notNullable().unique();
    table.specificType('permissions', 'text[]').notNullable();
    table.timestamp('expires_at', { useTz: true }).notNullable();
    table.timestamp('last_used_at', { useTz: true }).nullable();
    table.timestamp('revoked_at', { useTz: true }).nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.primary(['tenant_id', 'id']);
    table.foreign('tenant_id')
      .references('id').inTable('tenants').onDelete('CASCADE');
    table.foreign(['tenant_id', 'user_id'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('CASCADE');
    table.check("key_hash ~ '^[0-9a-f]{64}$'", [], 'api_keys_hash_valid');
    table.check('cardinality(permissions) > 0', [], 'api_keys_permissions_nonempty');
    table.check('expires_at > created_at', [], 'api_keys_expiry_valid');
    table.index(['tenant_id', 'created_at'], 'api_keys_tenant_created_idx');
    table.index(['tenant_id', 'expires_at', 'revoked_at'], 'api_keys_tenant_validity_idx');
  });

  await knex.raw('ALTER TABLE ?? ENABLE ROW LEVEL SECURITY', ['api_keys']);
  await knex.raw('ALTER TABLE ?? FORCE ROW LEVEL SECURITY', ['api_keys']);
  await knex.raw(
    "CREATE POLICY ?? ON ?? USING (tenant_id::text = current_setting('app.tenant_id', true)) WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true))",
    ['api_keys_tenant_isolation', 'api_keys'],
  );

  await knex('permissions')
    .insert({
      code: 'api-keys:manage',
      description: 'Gérer les clés API du tenant',
    })
    .onConflict('code')
    .ignore();
  await knex('role_permissions')
    .insert({ role_code: 'ORG_ADMIN', permission_code: 'api-keys:manage' })
    .onConflict(['role_code', 'permission_code'])
    .ignore();
};

exports.down = async function down(knex) {
  await knex('role_permissions')
    .where({ permission_code: 'api-keys:manage' })
    .del();
  await knex('permissions')
    .where({ code: 'api-keys:manage' })
    .del();
  await knex.schema.dropTableIfExists('api_keys');
};
