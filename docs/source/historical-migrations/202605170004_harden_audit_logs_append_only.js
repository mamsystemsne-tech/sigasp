async function hasTable(knex, tableName) {
  return knex.schema.hasTable(tableName);
}

async function addColumnIfMissing(knex, tableName, columnName, callback) {
  if (!(await hasTable(knex, tableName))) {
    return;
  }

  if (await knex.schema.hasColumn(tableName, columnName)) {
    return;
  }

  await knex.schema.alterTable(tableName, callback);
}

exports.up = async function up(knex) {
  if (!(await hasTable(knex, "audit_logs"))) {
    return;
  }

  await addColumnIfMissing(knex, "audit_logs", "module", (table) => {
    table.string("module", 100).nullable();
  });

  await addColumnIfMissing(knex, "audit_logs", "old_data", (table) => {
    table.jsonb("old_data").nullable();
  });

  await addColumnIfMissing(knex, "audit_logs", "new_data", (table) => {
    table.jsonb("new_data").nullable();
  });

  await addColumnIfMissing(knex, "audit_logs", "device", (table) => {
    table.string("device").nullable();
  });

  await addColumnIfMissing(knex, "audit_logs", "created_at", (table) => {
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
  });

  await knex("audit_logs")
    .whereNull("module")
    .update({ module: knex.raw("entity_type") });

  await knex("audit_logs")
    .whereNull("new_data")
    .whereNotNull("changes")
    .update({ new_data: knex.raw("changes") });

  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);

  if (!isPostgres) {
    return;
  }

  await knex.raw(`
    CREATE OR REPLACE FUNCTION prevent_audit_logs_mutation()
    RETURNS trigger AS $$
    BEGIN
      RAISE EXCEPTION 'audit_logs is append-only';
    END;
    $$ LANGUAGE plpgsql;
  `);

  await knex.raw(`DROP TRIGGER IF EXISTS audit_logs_append_only_update ON audit_logs`);
  await knex.raw(`DROP TRIGGER IF EXISTS audit_logs_append_only_delete ON audit_logs`);

  await knex.raw(`
    CREATE TRIGGER audit_logs_append_only_update
    BEFORE UPDATE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION prevent_audit_logs_mutation()
  `);

  await knex.raw(`
    CREATE TRIGGER audit_logs_append_only_delete
    BEFORE DELETE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION prevent_audit_logs_mutation()
  `);
};

exports.down = async function down(knex) {
  if (!(await hasTable(knex, "audit_logs"))) {
    return;
  }

  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);

  if (isPostgres) {
    await knex.raw(`DROP TRIGGER IF EXISTS audit_logs_append_only_update ON audit_logs`);
    await knex.raw(`DROP TRIGGER IF EXISTS audit_logs_append_only_delete ON audit_logs`);
    await knex.raw(`DROP FUNCTION IF EXISTS prevent_audit_logs_mutation()`);
  }

  for (const columnName of ["created_at", "device", "new_data", "old_data", "module"]) {
    if (await knex.schema.hasColumn("audit_logs", columnName)) {
      await knex.schema.alterTable("audit_logs", (table) => {
        table.dropColumn(columnName);
      });
    }
  }
};
