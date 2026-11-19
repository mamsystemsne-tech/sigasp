'use strict';

exports.up = async function up(knex) {
  await knex.schema.createTable('auth_mfa_recovery_requests', (table) => {
    table.uuid('tenant_id').notNullable();
    table.uuid('id').notNullable();
    table.uuid('target_user_id').notNullable();
    table.uuid('requested_by_user_id').notNullable();
    table.uuid('approved_by_user_id').nullable();
    table.string('case_reference', 100).notNullable();
    table.string('status', 16).notNullable().defaultTo('pending');
    table.timestamp('expires_at', { useTz: true }).notNullable();
    table.timestamp('approved_at', { useTz: true }).nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.primary(['tenant_id', 'id']);
    table.foreign('tenant_id')
      .references('id').inTable('tenants').onDelete('CASCADE');
    table.foreign(['tenant_id', 'target_user_id'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('CASCADE');
    table.foreign(['tenant_id', 'requested_by_user_id'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('CASCADE');
    table.foreign(['tenant_id', 'approved_by_user_id'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('CASCADE');
    table.check(
      "status in ('pending', 'approved', 'expired', 'cancelled')",
      [],
      'auth_mfa_recovery_request_status_valid',
    );
    table.check(
      'approved_by_user_id is null or approved_by_user_id <> requested_by_user_id',
      [],
      'auth_mfa_recovery_request_distinct_approver',
    );
    table.check(
      'expires_at > created_at',
      [],
      'auth_mfa_recovery_request_expiry_valid',
    );
    table.check(
      "(status = 'approved' and approved_by_user_id is not null and approved_at is not null) or (status <> 'approved' and approved_by_user_id is null and approved_at is null)",
      [],
      'auth_mfa_recovery_request_approval_state_valid',
    );
    table.index(
      ['tenant_id', 'target_user_id', 'status', 'expires_at'],
      'auth_mfa_recovery_target_status_idx',
    );
    table.index(
      ['tenant_id', 'status', 'expires_at'],
      'auth_mfa_recovery_pending_idx',
    );
  });

  await knex.raw('ALTER TABLE ?? ENABLE ROW LEVEL SECURITY', ['auth_mfa_recovery_requests']);
  await knex.raw('ALTER TABLE ?? FORCE ROW LEVEL SECURITY', ['auth_mfa_recovery_requests']);
  await knex.raw(
    "CREATE POLICY ?? ON ?? USING (tenant_id::text = current_setting('app.tenant_id', true)) WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true))",
    ['auth_mfa_recovery_requests_tenant_isolation', 'auth_mfa_recovery_requests'],
  );
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('auth_mfa_recovery_requests');
};
