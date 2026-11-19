'use strict';

exports.up = async function up(knex) {
  await knex.schema.createTable('auth_mfa', (table) => {
    table.uuid('tenant_id').notNullable();
    table.uuid('user_id').notNullable();
    table.text('secret_ciphertext').notNullable();
    table.string('secret_iv', 16).notNullable();
    table.string('secret_tag', 22).notNullable();
    table.timestamp('enrollment_expires_at', { useTz: true }).nullable();
    table.timestamp('enabled_at', { useTz: true }).nullable();
    table.bigInteger('last_used_step').nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.primary(['tenant_id', 'user_id']);
    table.foreign(['tenant_id', 'user_id'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('CASCADE');
    table.check(
      '(enabled_at IS NULL AND enrollment_expires_at IS NOT NULL) OR (enabled_at IS NOT NULL AND enrollment_expires_at IS NULL)',
      [],
      'auth_mfa_enrollment_state_check',
    );
  });

  await knex.schema.createTable('auth_mfa_recovery_codes', (table) => {
    table.uuid('tenant_id').notNullable();
    table.uuid('user_id').notNullable();
    table.string('code_hash', 64).notNullable();
    table.timestamp('used_at', { useTz: true }).nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.primary(['tenant_id', 'user_id', 'code_hash']);
    table.foreign(['tenant_id', 'user_id'])
      .references(['tenant_id', 'user_id']).inTable('auth_mfa').onDelete('CASCADE');
  });

  for (const table of ['auth_mfa', 'auth_mfa_recovery_codes']) {
    await knex.raw('ALTER TABLE ?? ENABLE ROW LEVEL SECURITY', [table]);
    await knex.raw('ALTER TABLE ?? FORCE ROW LEVEL SECURITY', [table]);
    await knex.raw(
      "CREATE POLICY ?? ON ?? USING (tenant_id::text = current_setting('app.tenant_id', true)) WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true))",
      [`${table}_tenant_isolation`, table],
    );
  }
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('auth_mfa_recovery_codes');
  await knex.schema.dropTableIfExists('auth_mfa');
};
