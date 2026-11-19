'use strict';

exports.up = async function up(knex) {
  await knex.schema.alterTable('workflow_assignments', (table) => {
    table.timestamp('deadline_at', { useTz: true }).nullable();
    table.boolean('deadline_specified').notNullable().defaultTo(false);
  });
  await knex.raw(`
    CREATE INDEX workflow_assignments_deadline_idx
      ON workflow_assignments (tenant_id, deadline_at, instance_id, instance_version, state)
      WHERE deadline_at IS NOT NULL
  `);
};

exports.down = async function down(knex) {
  await knex.raw('DROP INDEX IF EXISTS workflow_assignments_deadline_idx');
  await knex.schema.alterTable('workflow_assignments', (table) => {
    table.dropColumn('deadline_specified');
    table.dropColumn('deadline_at');
  });
};
