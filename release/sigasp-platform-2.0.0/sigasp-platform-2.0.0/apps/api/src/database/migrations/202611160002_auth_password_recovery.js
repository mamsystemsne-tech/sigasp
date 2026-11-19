'use strict';

exports.up = async function up(knex) {
  await knex.schema.createTable('auth_password_recovery_tokens', (table) => {
    table.uuid('tenant_id').notNullable();
    table.uuid('user_id').notNullable();
    table.string('token_hash', 64).notNullable();
    table.timestamp('expires_at', { useTz: true }).notNullable();
    table.timestamp('used_at', { useTz: true }).nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.primary(['tenant_id', 'user_id', 'token_hash']);
    table.foreign(['tenant_id', 'user_id'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('CASCADE');
    table.check("token_hash ~ '^[0-9a-f]{64}$'", [], 'auth_password_recovery_token_hash_valid');
    table.check('expires_at > created_at', [], 'auth_password_recovery_expiry_valid');
  });

  await knex.raw('ALTER TABLE ?? ENABLE ROW LEVEL SECURITY', ['auth_password_recovery_tokens']);
  await knex.raw('ALTER TABLE ?? FORCE ROW LEVEL SECURITY', ['auth_password_recovery_tokens']);
  await knex.raw(
    "CREATE POLICY ?? ON ?? USING (tenant_id::text = current_setting('app.tenant_id', true)) WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true))",
    ['auth_password_recovery_tokens_tenant_isolation', 'auth_password_recovery_tokens'],
  );

  await knex('permissions')
    .insert({ code: 'users:recover', description: 'Initier une récupération de compte' })
    .onConflict('code')
    .ignore();
  await knex('role_permissions')
    .insert({ role_code: 'ORG_ADMIN', permission_code: 'users:recover' })
    .onConflict(['role_code', 'permission_code'])
    .ignore();
};

exports.down = async function down(knex) {
  await knex('role_permissions')
    .where({ permission_code: 'users:recover' })
    .del();
  await knex('permissions')
    .where({ code: 'users:recover' })
    .del();
  await knex.schema.dropTableIfExists('auth_password_recovery_tokens');
};
