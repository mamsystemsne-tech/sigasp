/**
 * SIGASP V041.2 — Canonical baseline migration.
 *
 * IMPORTANT:
 * This migration is a controlled integration gate. It does not silently
 * translate the legacy migrations. The canonical SQL under 10_SQL remains
 * the functional schema source until every DDL statement is ported and
 * verified.
 */
exports.up = async function up(knex) {
  await knex.raw('create extension if not exists "pgcrypto"');

  const schemas = ["ref", "org", "sec", "procurement", "inventory", "finance", "audit"];
  for (const schema of schemas) {
    await knex.raw(`create schema if not exists "${schema}"`);
  }
};

exports.down = async function down() {
  // Do not drop business schemas automatically in shared environments.
  // Destructive rollback must be an explicit controlled operation.
};
