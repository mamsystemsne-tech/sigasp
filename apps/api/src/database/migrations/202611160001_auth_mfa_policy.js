'use strict';

exports.up = async function up(knex) {
  await knex.schema.createTable('auth_mfa_policies', (table) => {
    table.uuid('tenant_id').primary()
      .references('id').inTable('tenants').onDelete('CASCADE');
    table.specificType('required_roles', 'text[]')
      .notNullable()
      .defaultTo(knex.raw("'{}'::text[]"));
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.check(
      "required_roles <@ ARRAY['ORG_ADMIN', 'STOCK_MANAGER', 'STOCK_VIEWER', 'WORKFLOW_MANAGER', 'PROCUREMENT_MANAGER', 'FINANCE_MANAGER', 'FINANCE_VIEWER']::text[]",
      [],
      'auth_mfa_policies_supported_roles_check',
    );
  });

  await knex.raw('ALTER TABLE ?? ENABLE ROW LEVEL SECURITY', ['auth_mfa_policies']);
  await knex.raw('ALTER TABLE ?? FORCE ROW LEVEL SECURITY', ['auth_mfa_policies']);
  await knex.raw(
    "CREATE POLICY ?? ON ?? USING (tenant_id::text = current_setting('app.tenant_id', true)) WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true))",
    ['auth_mfa_policies_tenant_isolation', 'auth_mfa_policies'],
  );

  await knex('permissions')
    .insert({ code: 'auth:mfa:manage', description: 'Gérer la politique MFA du tenant' })
    .onConflict('code')
    .ignore();
  await knex('role_permissions')
    .insert({ role_code: 'ORG_ADMIN', permission_code: 'auth:mfa:manage' })
    .onConflict(['role_code', 'permission_code'])
    .ignore();
};

exports.down = async function down(knex) {
  await knex('role_permissions')
    .where({ permission_code: 'auth:mfa:manage' })
    .del();
  await knex('permissions')
    .where({ code: 'auth:mfa:manage' })
    .del();
  await knex.schema.dropTableIfExists('auth_mfa_policies');
};
