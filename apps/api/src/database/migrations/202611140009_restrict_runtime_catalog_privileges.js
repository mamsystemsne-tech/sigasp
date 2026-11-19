'use strict';

const READ_ONLY_TABLES = ['tenants', 'roles', 'permissions', 'role_permissions'];
const MIGRATION_TABLES = ['knex_migrations', 'knex_migrations_lock'];

function getRuntimeRole() {
  const runtimeRole = process.env.DATABASE_USER;
  if (!runtimeRole) {
    throw new Error('DATABASE_USER is required to restrict runtime database privileges');
  }
  return runtimeRole;
}

exports.up = async function up(knex) {
  const runtimeRole = getRuntimeRole();

  for (const table of READ_ONLY_TABLES) {
    await knex.raw('REVOKE INSERT, UPDATE, DELETE ON TABLE ?? FROM ??', [table, runtimeRole]);
    await knex.raw('GRANT SELECT ON TABLE ?? TO ??', [table, runtimeRole]);
  }

  for (const table of MIGRATION_TABLES) {
    await knex.raw('REVOKE ALL PRIVILEGES ON TABLE ?? FROM ??', [table, runtimeRole]);
  }

  await knex.raw('REVOKE UPDATE, DELETE ON TABLE audit_logs FROM ??', [runtimeRole]);
};

exports.down = async function down(knex) {
  const runtimeRole = getRuntimeRole();

  for (const table of [...READ_ONLY_TABLES, ...MIGRATION_TABLES]) {
    await knex.raw('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE ?? TO ??', [table, runtimeRole]);
  }

  await knex.raw('GRANT UPDATE, DELETE ON TABLE audit_logs TO ??', [runtimeRole]);
};
