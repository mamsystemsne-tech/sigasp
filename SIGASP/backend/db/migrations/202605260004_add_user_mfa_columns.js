exports.up = async function up(knex) {
  const hasUsers = await knex.schema.hasTable("users");
  if (!hasUsers) {
    return;
  }

  const columns = [
    { name: "mfa_enabled", builder: (table) => table.boolean("mfa_enabled").notNullable().defaultTo(false) },
    { name: "mfa_secret", builder: (table) => table.text("mfa_secret").nullable() },
    { name: "mfa_enabled_at", builder: (table) => table.timestamp("mfa_enabled_at", { useTz: true }).nullable() }
  ];

  for (const column of columns) {
    const exists = await knex.schema.hasColumn("users", column.name);
    if (!exists) {
      await knex.schema.alterTable("users", column.builder);
    }
  }

  await knex.raw("CREATE INDEX IF NOT EXISTS users_mfa_enabled_idx ON users(mfa_enabled)");
};

exports.down = async function down(knex) {
  const hasUsers = await knex.schema.hasTable("users");
  if (!hasUsers) {
    return;
  }

  await knex.raw("DROP INDEX IF EXISTS users_mfa_enabled_idx");

  for (const column of ["mfa_enabled_at", "mfa_secret", "mfa_enabled"]) {
    const exists = await knex.schema.hasColumn("users", column);
    if (exists) {
      await knex.schema.alterTable("users", (table) => {
        table.dropColumn(column);
      });
    }
  }
};
