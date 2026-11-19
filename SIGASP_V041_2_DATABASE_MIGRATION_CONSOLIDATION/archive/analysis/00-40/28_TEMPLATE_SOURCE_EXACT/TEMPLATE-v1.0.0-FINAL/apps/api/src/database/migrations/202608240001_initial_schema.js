exports.up = async function up(knex) {
  await knex.schema.createTable("users", table => {
    table.uuid("id").primary(); table.string("email", 320).notNullable().unique();
    table.string("password_hash", 255).notNullable(); table.string("name", 120).notNullable();
    table.string("phone", 40); table.string("role", 32).notNullable().defaultTo("member");
    table.timestamps(true, true);
  });
  await knex.schema.createTable("sessions", table => {
    table.uuid("id").primary(); table.uuid("user_id").notNullable().references("id").inTable("users").onDelete("CASCADE");
    table.string("token_hash", 128).notNullable().unique(); table.timestamp("expires_at", { useTz: true }).notNullable();
    table.timestamp("revoked_at", { useTz: true }); table.timestamps(true, true);
  });
  await knex.schema.createTable("invoices", table => {
    table.uuid("id").primary(); table.uuid("owner_id").notNullable().references("id").inTable("users").onDelete("CASCADE");
    table.string("number", 64).notNullable().unique(); table.string("client", 255).notNullable();
    table.decimal("amount", 12, 2).notNullable(); table.string("status", 32).notNullable().defaultTo("draft");
    table.date("issued_on").notNullable(); table.timestamps(true, true); table.index(["owner_id", "created_at"]);
  });
  await knex.schema.createTable("messages", table => {
    table.uuid("id").primary(); table.uuid("sender_id").notNullable().references("id").inTable("users").onDelete("CASCADE");
    table.uuid("recipient_id").notNullable().references("id").inTable("users").onDelete("CASCADE");
    table.string("subject", 255).notNullable(); table.text("body").notNullable(); table.timestamp("read_at", { useTz: true }); table.timestamps(true, true);
    table.index(["recipient_id", "created_at"]);
  });
  await knex.schema.createTable("events", table => {
    table.uuid("id").primary(); table.uuid("owner_id").notNullable().references("id").inTable("users").onDelete("CASCADE");
    table.string("title", 255).notNullable(); table.text("description"); table.timestamp("starts_at", { useTz: true }).notNullable();
    table.timestamp("ends_at", { useTz: true }).notNullable(); table.timestamps(true, true); table.index(["owner_id", "starts_at"]);
  });
  await knex.schema.createTable("contacts", table => {
    table.uuid("id").primary(); table.uuid("owner_id").notNullable().references("id").inTable("users").onDelete("CASCADE");
    table.string("name", 120).notNullable(); table.string("email", 320); table.string("status", 16).notNullable().defaultTo("offline"); table.timestamps(true, true);
    table.index(["owner_id", "name"]);
  });
  await knex.schema.createTable("chat_messages", table => {
    table.uuid("id").primary(); table.uuid("sender_id").notNullable().references("id").inTable("users").onDelete("CASCADE");
    table.uuid("recipient_id").notNullable().references("id").inTable("users").onDelete("CASCADE"); table.text("body").notNullable(); table.timestamps(true, true);
    table.index(["sender_id", "recipient_id", "created_at"]);
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists("chat_messages"); await knex.schema.dropTableIfExists("contacts");
  await knex.schema.dropTableIfExists("events"); await knex.schema.dropTableIfExists("messages");
  await knex.schema.dropTableIfExists("invoices"); await knex.schema.dropTableIfExists("sessions"); await knex.schema.dropTableIfExists("users");
};
