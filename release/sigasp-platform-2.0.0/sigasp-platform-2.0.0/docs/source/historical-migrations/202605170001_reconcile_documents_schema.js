async function addColumnIfMissing(knex, tableName, columnName, callback) {
  const exists = await knex.schema.hasColumn(tableName, columnName);
  if (!exists) {
    await knex.schema.alterTable(tableName, (table) => callback(table));
  }
}

async function updateIfColumnsExist(knex, tableName, targetColumn, sourceColumn) {
  const hasTarget = await knex.schema.hasColumn(tableName, targetColumn);
  const hasSource = await knex.schema.hasColumn(tableName, sourceColumn);

  if (!hasTarget || !hasSource) {
    return;
  }

  await knex(tableName)
    .whereNull(targetColumn)
    .update({ [targetColumn]: knex.ref(sourceColumn) });
}

exports.up = async function up(knex) {
  const hasDocuments = await knex.schema.hasTable("documents");
  if (!hasDocuments) {
    return;
  }

  await addColumnIfMissing(knex, "documents", "name", (table) => {
    table.string("name", 255).nullable();
  });
  await addColumnIfMissing(knex, "documents", "original_name", (table) => {
    table.string("original_name", 255).nullable();
  });
  await addColumnIfMissing(knex, "documents", "size_bytes", (table) => {
    table.bigInteger("size_bytes").nullable();
  });
  await addColumnIfMissing(knex, "documents", "file_path", (table) => {
    table.string("file_path").nullable();
  });
  await addColumnIfMissing(knex, "documents", "linked_entity_id", (table) => {
    table.integer("linked_entity_id").unsigned().nullable();
  });
  await addColumnIfMissing(knex, "documents", "linked_id", (table) => {
    table.integer("linked_id").unsigned().nullable();
  });
  await addColumnIfMissing(knex, "documents", "file_name", (table) => {
    table.string("file_name", 255).nullable();
  });
  await addColumnIfMissing(knex, "documents", "file_size", (table) => {
    table.integer("file_size").unsigned().nullable();
  });
  await addColumnIfMissing(knex, "documents", "description", (table) => {
    table.text("description").nullable();
  });
  await addColumnIfMissing(knex, "documents", "status", (table) => {
    table.string("status", 30).notNullable().defaultTo("UPLOADED");
  });
  await addColumnIfMissing(knex, "documents", "metadata", (table) => {
    if (knex.client.config.client === "pg") {
      table.jsonb("metadata").notNullable().defaultTo("{}");
    } else {
      table.json("metadata").notNullable().defaultTo("{}");
    }
  });

  await updateIfColumnsExist(knex, "documents", "name", "file_name");
  await updateIfColumnsExist(knex, "documents", "original_name", "file_name");
  await updateIfColumnsExist(knex, "documents", "size_bytes", "file_size");
  await updateIfColumnsExist(knex, "documents", "file_path", "file_url");
  await updateIfColumnsExist(knex, "documents", "linked_entity_id", "linked_id");
  await updateIfColumnsExist(knex, "documents", "file_name", "name");
  await updateIfColumnsExist(knex, "documents", "file_size", "size_bytes");
  await updateIfColumnsExist(knex, "documents", "linked_id", "linked_entity_id");

  await knex("documents")
    .whereNull("status")
    .update({ status: "UPLOADED" });
};

exports.down = async function down() {
  // Additive compatibility migration: rolling it back could remove legacy or target
  // document columns depending on the starting schema, so we keep existing data.
};
