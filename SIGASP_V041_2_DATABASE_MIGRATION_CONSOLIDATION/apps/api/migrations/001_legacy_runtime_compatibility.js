exports.up = async function up(knex) {
  await knex.schema.createTableIfNotExists("users", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.string("username").notNullable().unique();
    table.string("password_hash").notNullable();
    table.boolean("active").notNullable().defaultTo(true);
    table.timestamps(true, true);
  });

  await knex.schema.createTableIfNotExists("purchase_requests", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.string("status").notNullable().defaultTo("DRAFT");
    table.string("reference").notNullable().unique();
    table.text("description");
    table.timestamps(true, true);
  });

  await knex.schema.createTableIfNotExists("inventory_layers", (table) => {
    table.increments("id").primary();
    table.string("sku");
    table.decimal("quantity_remaining", 14, 3);
    table.decimal("unit_cost", 18, 4);
    table.timestamp("expires_at");
    table.timestamps(true, true);
  });

  await knex.schema.createTableIfNotExists("inventory_movements", (table) => {
    table.increments("id").primary();
    table.string("sku");
    table.string("type");
    table.decimal("quantity", 14, 3);
    table.decimal("unit_cost", 18, 4);
    table.timestamps(true, true);
  });

  await knex.schema.createTableIfNotExists("accounting_rules", (table) => {
    table.increments("id");
    table.string("event_type").unique();
    table.string("journal_code");
    table.string("debit_account");
    table.string("credit_account");
    table.boolean("active").defaultTo(true);
  });

  await knex.schema.createTableIfNotExists("journal_entries", (table) => {
    table.increments("id");
    table.string("reference");
    table.string("event_type");
    table.string("journal_code");
    table.decimal("amount", 18, 4);
    table.timestamps(true, true);
  });

  await knex.schema.createTableIfNotExists("journal_lines", (table) => {
    table.increments("id");
    table.integer("entry_id").references("id").inTable("journal_entries");
    table.string("account_code");
    table.decimal("debit", 18, 4);
    table.decimal("credit", 18, 4);
  });

  await knex.schema.createTableIfNotExists("purchase_orders", (table) => {
    table.increments("id");
    table.string("reference").unique().notNullable();
    table.string("supplier_code").notNullable();
    table.string("status").notNullable();
    table.timestamps(true, true);
  });

  await knex.schema.createTableIfNotExists("purchase_order_lines", (table) => {
    table.increments("id");
    table.integer("purchase_order_id").references("id").inTable("purchase_orders").onDelete("CASCADE");
    table.string("sku").notNullable();
    table.decimal("quantity_ordered", 14, 3).notNullable();
    table.decimal("quantity_received", 14, 3).notNullable().defaultTo(0);
    table.decimal("unit_price", 18, 4).notNullable();
  });

  await knex.schema.createTableIfNotExists("goods_receipts", (table) => {
    table.increments("id");
    table.string("reference").unique().notNullable();
    table.integer("purchase_order_id").references("id").inTable("purchase_orders");
    table.string("status").notNullable();
    table.timestamps(true, true);
  });

  await knex.schema.createTableIfNotExists("goods_receipt_lines", (table) => {
    table.increments("id");
    table.integer("goods_receipt_id").references("id").inTable("goods_receipts").onDelete("CASCADE");
    table.string("sku");
    table.decimal("quantity_received", 14, 3);
    table.decimal("unit_cost", 18, 4);
  });

  await knex.schema.createTableIfNotExists("audit_events", (table) => {
    table.increments("id");
    table.string("actor_id");
    table.string("action").notNullable();
    table.string("entity_type").notNullable();
    table.string("entity_id");
    table.text("before_state");
    table.text("after_state");
    table.timestamps(true, true);
  });
};

exports.down = async function down(knex) {
  for (const tableName of [
    "audit_events",
    "goods_receipt_lines",
    "goods_receipts",
    "purchase_order_lines",
    "purchase_orders",
    "journal_lines",
    "journal_entries",
    "accounting_rules",
    "inventory_movements",
    "inventory_layers",
    "purchase_requests",
    "users"
  ]) {
    await knex.schema.dropTableIfExists(tableName);
  }
};
