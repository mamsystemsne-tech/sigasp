/**
 * Migration - 202605260002_add_postgres_ledger_tables.js
 * Creer les tables de ledger stock et paiement pour la source de verite operative.
 */

async function addConstraintIfMissing(knex, tableName, constraintName, constraintSql) {
  await knex.raw(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = '${constraintName}'
      ) THEN
        ALTER TABLE "${tableName}"
        ADD CONSTRAINT ${constraintName} ${constraintSql};
      END IF;
    END $$;
  `);
}

exports.up = async function up(knex) {
  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);

  if (!isPostgres) {
    return;
  }

  const stockLedgerExists = await knex.schema.hasTable("stock_ledger");
  if (!stockLedgerExists) {
    await knex.schema.createTable("stock_ledger", (table) => {
      table.bigIncrements("id").primary();
      table.uuid("tenant_id").notNullable();
      table.integer("organization_id").unsigned().notNullable();
      table.bigInteger("product_id").unsigned().notNullable();
      table.integer("warehouse_id").unsigned().nullable();
      table.string("movement_type", 50).notNullable();
      table.integer("quantity").notNullable();
      table.string("reference_type", 100).notNullable();
      table.bigInteger("reference_id").notNullable();
      table.string("reason", 255).notNullable();
      table.jsonb("metadata").notNullable().defaultTo("{}");
      table.bigInteger("created_by").unsigned().nullable();
      table.timestamps(true, true);

      table.foreign("organization_id").references("id").inTable("organizations").onDelete("CASCADE");
      table.foreign("product_id").references("id").inTable("products").onDelete("CASCADE");
      table.foreign("warehouse_id").references("id").inTable("warehouses").onDelete("SET NULL");
      table.foreign("created_by").references("id").inTable("users").onDelete("SET NULL");
      table.index(["tenant_id", "organization_id", "created_at"]);
      table.index(["product_id", "created_at"]);
      table.index(["warehouse_id", "created_at"]);
      table.index(["movement_type"]);
    });
  }

  const paymentLedgerExists = await knex.schema.hasTable("payment_ledger");
  if (!paymentLedgerExists) {
    await knex.schema.createTable("payment_ledger", (table) => {
      table.bigIncrements("id").primary();
      table.uuid("tenant_id").notNullable();
      table.integer("organization_id").unsigned().notNullable();
      table.bigInteger("purchase_id").unsigned().notNullable();
      table.bigInteger("payment_id").unsigned().nullable();
      table.decimal("amount", 14, 2).notNullable();
      table.string("status", 30).notNullable();
      table.string("method", 30).notNullable();
      table.jsonb("metadata").notNullable().defaultTo("{}");
      table.bigInteger("created_by").unsigned().nullable();
      table.timestamps(true, true);

      table.foreign("organization_id").references("id").inTable("organizations").onDelete("CASCADE");
      table.foreign("purchase_id").references("id").inTable("purchases").onDelete("CASCADE");
      table.foreign("payment_id").references("id").inTable("payments").onDelete("SET NULL");
      table.foreign("created_by").references("id").inTable("users").onDelete("SET NULL");
      table.index(["tenant_id", "organization_id", "created_at"]);
      table.index(["purchase_id", "created_at"]);
      table.index(["payment_id"]);
    });
  }

  await addConstraintIfMissing(knex, "payment_ledger", "payment_ledger_amount_positive", "CHECK (amount > 0)");
  await addConstraintIfMissing(
    knex,
    "payment_ledger",
    "payment_ledger_status_valid",
    "CHECK (status IN ('PENDING', 'COMPLETED', 'CANCELLED', 'REFUNDED'))"
  );
  await addConstraintIfMissing(knex, "stock_ledger", "stock_ledger_quantity_positive", "CHECK (quantity > 0)");
  await addConstraintIfMissing(
    knex,
    "stock_ledger",
    "stock_ledger_movement_type_valid",
    "CHECK (movement_type IN ('IN', 'OUT', 'ADJUSTMENT', 'TRANSFER_IN', 'TRANSFER_OUT'))"
  );

  await knex.raw(`CREATE OR REPLACE VIEW stock_balances AS
    SELECT
      sl.tenant_id,
      sl.organization_id,
      sl.product_id,
      COALESCE(SUM(CASE WHEN sl.movement_type IN ('IN', 'TRANSFER_IN') THEN sl.quantity ELSE 0 END), 0)
      - COALESCE(SUM(CASE WHEN sl.movement_type IN ('OUT', 'TRANSFER_OUT') THEN sl.quantity ELSE 0 END), 0) AS available_quantity
    FROM stock_ledger sl
    GROUP BY sl.tenant_id, sl.organization_id, sl.product_id`);
};

exports.down = async function down(knex) {
  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);

  if (!isPostgres) {
    return;
  }

  await knex.raw(`DROP VIEW IF EXISTS stock_balances`);
  await knex.raw(`DROP TABLE IF EXISTS payment_ledger`);
  await knex.raw(`DROP TABLE IF EXISTS stock_ledger`);
};
