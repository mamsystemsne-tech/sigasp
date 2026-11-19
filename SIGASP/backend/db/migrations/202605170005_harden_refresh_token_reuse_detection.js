async function hasRefreshTokens(knex) {
  return knex.schema.hasTable("refresh_tokens");
}

async function addColumnIfMissing(knex, columnName, callback) {
  if (!(await hasRefreshTokens(knex))) {
    return;
  }

  if (await knex.schema.hasColumn("refresh_tokens", columnName)) {
    return;
  }

  await knex.schema.alterTable("refresh_tokens", callback);
}

exports.up = async function up(knex) {
  await addColumnIfMissing(knex, "revoked_reason", (table) => {
    table.string("revoked_reason", 100).nullable();
  });

  await addColumnIfMissing(knex, "replaced_by_token_id", (table) => {
    table.integer("replaced_by_token_id").nullable();
  });

  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);

  if (isPostgres && (await hasRefreshTokens(knex))) {
    await knex.raw(`ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY`);
    await knex.raw(`ALTER TABLE refresh_tokens FORCE ROW LEVEL SECURITY`);
  }
};

exports.down = async function down(knex) {
  if (!(await hasRefreshTokens(knex))) {
    return;
  }

  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);

  if (isPostgres) {
    await knex.raw(`ALTER TABLE refresh_tokens NO FORCE ROW LEVEL SECURITY`);
  }

  for (const columnName of ["replaced_by_token_id", "revoked_reason"]) {
    if (await knex.schema.hasColumn("refresh_tokens", columnName)) {
      await knex.schema.alterTable("refresh_tokens", (table) => {
        table.dropColumn(columnName);
      });
    }
  }
};
