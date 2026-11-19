const enterpriseRoles = [
  "SUPER_ADMIN",
  "ORG_ADMIN",
  "PROCUREMENT",
  "FINANCE",
  "PHARMACY",
  "WAREHOUSE",
  "AUDITOR",
  "VIEWER"
];

exports.up = async function up(knex) {
  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);

  if (!isPostgres) {
    return;
  }

  for (const role of enterpriseRoles) {
    await knex.raw(`ALTER TYPE user_role ADD VALUE IF NOT EXISTS '${role}'`);
  }
};

exports.down = async function down() {
  // PostgreSQL cannot safely remove enum values in-place. Keep this migration additive.
};
