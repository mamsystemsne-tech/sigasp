/**
 * @param {import('knex').Knex} knex
 */
exports.up = async function up(knex) {
  async function createTableIfMissing(tableName, callback) {
    const exists = await knex.schema.hasTable(tableName);

    if (!exists) {
      await knex.schema.createTable(tableName, callback);
    }
  }

  // Create ENUM types (PostgreSQL) or skip for SQLite
  if (knex.client.config.client === 'pg') {
    await knex.raw(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
          CREATE TYPE user_role AS ENUM (
            'SUPER_ADMIN',
            'ORG_ADMIN',
            'PROCUREMENT',
            'FINANCE',
            'PHARMACY',
            'WAREHOUSE',
            'AUDITOR',
            'VIEWER',
            'ADMIN',
            'MANAGER',
            'AGENT'
          );
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'purchase_status') THEN
          CREATE TYPE purchase_status AS ENUM ('PENDING', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED');
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_method') THEN
          CREATE TYPE payment_method AS ENUM ('CASH', 'BANK_TRANSFER', 'MOBILE_MONEY', 'CHEQUE');
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
          CREATE TYPE payment_status AS ENUM ('PENDING', 'COMPLETED', 'CANCELLED');
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'sync_operation') THEN
          CREATE TYPE sync_operation AS ENUM ('INSERT', 'UPDATE', 'DELETE');
        END IF;
      END $$;
    `);
  }

  await createTableIfMissing("users", (table) => {
    table.bigIncrements("id").primary();
    table.string("full_name").notNullable();
    table.string("email").notNullable().unique();
    table.string("password_hash").notNullable();
    if (knex.client.config.client === 'pg') {
      table.specificType("role", "user_role").notNullable().defaultTo("AGENT");
    } else {
      table.string("role", 20).notNullable().defaultTo("AGENT").checkIn([
        'SUPER_ADMIN',
        'ORG_ADMIN',
        'PROCUREMENT',
        'FINANCE',
        'PHARMACY',
        'WAREHOUSE',
        'AUDITOR',
        'VIEWER',
        'ADMIN',
        'MANAGER',
        'AGENT'
      ]);
    }
    table.timestamps(true, true);
  });

  await createTableIfMissing("suppliers", (table) => {
    table.bigIncrements("id").primary();
    table.string("code").notNullable().unique();
    table.string("name").notNullable();
    table.string("email");
    table.string("phone");
    table.text("address");
    table.timestamp("last_synced_at");
    table.bigInteger("sync_version").notNullable().defaultTo(1);
    table.timestamps(true, true);
  });

  await createTableIfMissing("products", (table) => {
    table.bigIncrements("id").primary();
    table.string("sku").notNullable().unique();
    table.string("name").notNullable();
    table.text("description").notNullable().defaultTo("");
    table.string("unit").notNullable().defaultTo("unit");
    table.decimal("unit_price", 12, 2).notNullable().defaultTo(0);
    table.integer("reorder_level").notNullable().defaultTo(0);
    table.bigInteger("sync_version").notNullable().defaultTo(1);
    table.timestamp("last_synced_at");
    table.timestamps(true, true);
  });

  await createTableIfMissing("stock_entries", (table) => {
    table.bigIncrements("id").primary();
    table.bigInteger("product_id").notNullable().references("id").inTable("products").onDelete("CASCADE");
    table.enum("operation", ["IN", "OUT"]).notNullable();
    table.integer("quantity").notNullable();
    table.string("reference_code");
    table.text("reason").notNullable();
    table.bigInteger("created_by").references("id").inTable("users").onDelete("SET NULL");
    if (knex.client.config.client === 'pg') {
      table.jsonb("metadata").notNullable().defaultTo("{}");
    } else {
      table.json("metadata").notNullable().defaultTo("{}");
    }
    table.timestamps(true, true);
  });

  await createTableIfMissing("purchases", (table) => {
    table.bigIncrements("id").primary();
    table.string("reference").notNullable().unique();
    table.bigInteger("supplier_id").notNullable().references("id").inTable("suppliers").onDelete("RESTRICT");
    if (knex.client.config.client === 'pg') {
      table.specificType("status", "purchase_status").notNullable().defaultTo("PENDING");
    } else {
      table.string("status", 20).notNullable().defaultTo("PENDING").checkIn(['PENDING', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED']);
    }
    table.date("expected_date");
    table.text("notes");
    table.decimal("total_amount", 14, 2).notNullable().defaultTo(0);
    table.bigInteger("created_by").references("id").inTable("users").onDelete("SET NULL");
    table.timestamps(true, true);
  });

  await createTableIfMissing("purchase_items", (table) => {
    table.bigIncrements("id").primary();
    table.bigInteger("purchase_id").notNullable().references("id").inTable("purchases").onDelete("CASCADE");
    table.bigInteger("product_id").notNullable().references("id").inTable("products").onDelete("RESTRICT");
    table.integer("quantity").notNullable();
    table.integer("received_quantity").notNullable().defaultTo(0);
    table.decimal("unit_price", 12, 2).notNullable().defaultTo(0);
    table.decimal("line_total", 14, 2).notNullable().defaultTo(0);
    table.timestamps(true, true);
  });

  await createTableIfMissing("payments", (table) => {
    table.bigIncrements("id").primary();
    table.string("reference").notNullable().unique();
    table.bigInteger("purchase_id").notNullable().references("id").inTable("purchases").onDelete("CASCADE");
    table.decimal("amount", 14, 2).notNullable();
    if (knex.client.config.client === 'pg') {
      table.specificType("method", "payment_method").notNullable();
      table.specificType("status", "payment_status").notNullable().defaultTo("COMPLETED");
    } else {
      table.string("method", 20).notNullable().checkIn(['CASH', 'BANK_TRANSFER', 'MOBILE_MONEY', 'CHEQUE']);
      table.string("status", 20).notNullable().defaultTo("COMPLETED").checkIn(['PENDING', 'COMPLETED', 'CANCELLED']);
    }
    table.date("paid_at").notNullable();
    table.text("notes");
    table.bigInteger("created_by").references("id").inTable("users").onDelete("SET NULL");
    table.timestamps(true, true);
  });

  await createTableIfMissing("sync_logs", (table) => {
    table.bigIncrements("id").primary();
    table.string("operation_id").notNullable().unique();
    table.string("table_name").notNullable();
    if (knex.client.config.client === 'pg') {
      table.specificType("operation", "sync_operation").notNullable();
      table.jsonb("payload").notNullable();
    } else {
      table.string("operation", 10).notNullable().checkIn(['INSERT', 'UPDATE', 'DELETE']);
      table.json("payload").notNullable();
    }
    table.string("origin_node").notNullable();
    table.boolean("applied").notNullable().defaultTo(false);
    table.timestamp("last_attempt_at");
    table.timestamp("applied_at");
    table.text("conflict_note");
    table.timestamps(true, true);
  });
};

/**
 * @param {import('knex').Knex} knex
 */
exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists("sync_logs");
  await knex.schema.dropTableIfExists("payments");
  await knex.schema.dropTableIfExists("purchase_items");
  await knex.schema.dropTableIfExists("purchases");
  await knex.schema.dropTableIfExists("stock_entries");
  await knex.schema.dropTableIfExists("products");
  await knex.schema.dropTableIfExists("suppliers");
  await knex.schema.dropTableIfExists("users");

  await knex.raw(`
    DROP TYPE IF EXISTS sync_operation;
    DROP TYPE IF EXISTS payment_status;
    DROP TYPE IF EXISTS payment_method;
    DROP TYPE IF EXISTS purchase_status;
    DROP TYPE IF EXISTS user_role;
  `);
};
