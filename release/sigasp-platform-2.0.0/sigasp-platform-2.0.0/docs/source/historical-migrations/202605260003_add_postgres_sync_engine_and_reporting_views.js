/**
 * Migration - 202605260003_add_postgres_sync_engine_and_reporting_views.js
 * Ajoute le moteur de sync et les vues métier de reporting pour staging/production.
 */

const tenantPolicyExpression = `(tenant_id::text = current_setting('app.tenant_id', true) OR organization_id::text = current_setting('app.organization_id', true))`;

async function ensureRls(knex, tableName) {
  await knex.raw(`ALTER TABLE "${tableName}" ENABLE ROW LEVEL SECURITY`);
  await knex.raw(`ALTER TABLE "${tableName}" FORCE ROW LEVEL SECURITY`);
  await knex.raw(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = '${tableName}'
          AND policyname = '${tableName}_tenant_isolation'
      ) THEN
        CREATE POLICY ${tableName}_tenant_isolation ON "${tableName}" FOR ALL USING (${tenantPolicyExpression});
      END IF;
    END $$;
  `);
}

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

  const deviceRegistryExists = await knex.schema.hasTable("device_registry");
  if (!deviceRegistryExists) {
    await knex.schema.createTable("device_registry", (table) => {
      table.uuid("id").primary();
      table.uuid("tenant_id").notNullable();
      table.integer("organization_id").unsigned().notNullable();
      table.string("platform", 100).notNullable();
      table.string("app_version", 50).notNullable();
      table.timestamp("last_seen_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
      table.timestamp("last_sync_at", { useTz: true }).nullable();
      table.timestamps(true, true);

      table.foreign("organization_id").references("id").inTable("organizations").onDelete("CASCADE");
      table.index(["tenant_id", "organization_id", "last_seen_at"]);
    });
  }

  const syncBatchesExists = await knex.schema.hasTable("sync_batches");
  if (!syncBatchesExists) {
    await knex.schema.createTable("sync_batches", (table) => {
      table.uuid("id").primary();
      table.uuid("tenant_id").notNullable();
      table.integer("organization_id").unsigned().notNullable();
      table.uuid("device_id").notNullable();
      table.string("client_version", 50).notNullable();
      table.string("payload_hash", 128).notNullable();
      table.string("status", 20).notNullable();
      table.integer("retry_count").unsigned().notNullable().defaultTo(0);
      table.timestamp("next_retry_at", { useTz: true }).nullable();
      table.text("last_error").nullable();
      table.timestamps(true, true);

      table.foreign("organization_id").references("id").inTable("organizations").onDelete("CASCADE");
      table.foreign("device_id").references("id").inTable("device_registry").onDelete("CASCADE");
      table.index(["tenant_id", "organization_id", "status", "created_at"]);
      table.index(["device_id", "created_at"]);
    });
  }

  const syncConflictsExists = await knex.schema.hasTable("sync_conflicts");
  if (!syncConflictsExists) {
    await knex.schema.createTable("sync_conflicts", (table) => {
      table.bigIncrements("id").primary();
      table.uuid("tenant_id").notNullable();
      table.integer("organization_id").unsigned().notNullable();
      table.string("operation_id", 255).notNullable();
      table.string("table_name", 100).notNullable();
      table.jsonb("local_payload").notNullable().defaultTo("{}");
      table.jsonb("server_payload").notNullable().defaultTo("{}");
      table.string("status", 20).notNullable().defaultTo("OPEN");
      table.text("resolution").nullable();
      table.bigInteger("resolved_by").unsigned().nullable();
      table.timestamp("resolved_at", { useTz: true }).nullable();
      table.timestamps(true, true);

      table.foreign("organization_id").references("id").inTable("organizations").onDelete("CASCADE");
      table.foreign("resolved_by").references("id").inTable("users").onDelete("SET NULL");
      table.index(["tenant_id", "organization_id", "status", "created_at"]);
      table.index(["operation_id"]);
    });
  }

  await addConstraintIfMissing(
    knex,
    "sync_batches",
    "sync_batches_status_valid",
    "CHECK (status IN ('PENDING', 'APPLIED', 'PARTIAL', 'FAILED'))"
  );
  await addConstraintIfMissing(
    knex,
    "sync_conflicts",
    "sync_conflicts_status_valid",
    "CHECK (status IN ('OPEN', 'RESOLVED', 'IGNORED'))"
  );

  await ensureRls(knex, "device_registry");
  await ensureRls(knex, "sync_batches");
  await ensureRls(knex, "sync_conflicts");

  await knex.raw(`CREATE OR REPLACE VIEW v_purchase_finance AS
    SELECT
      p.id AS purchase_id,
      p.reference,
      p.status,
      p.total_amount,
      COALESCE(SUM(pay.amount), 0) AS paid_amount,
      (p.total_amount - COALESCE(SUM(pay.amount), 0)) AS remaining_amount
    FROM purchases p
    LEFT JOIN payments pay
      ON pay.purchase_id = p.id
    GROUP BY p.id, p.reference, p.status, p.total_amount`);

  await knex.raw(`CREATE OR REPLACE VIEW v_stock_health AS
    SELECT
      pr.id AS product_id,
      pr.sku,
      pr.name,
      COALESCE(sb.available_quantity, 0) AS available_quantity,
      pr.min_stock_level,
      CASE
        WHEN COALESCE(sb.available_quantity, 0) < pr.min_stock_level THEN 'LOW_STOCK'
        ELSE 'OK'
      END AS stock_status
    FROM products pr
    LEFT JOIN stock_balances sb
      ON sb.product_id = pr.id
    GROUP BY pr.id, pr.sku, pr.name, sb.available_quantity, pr.min_stock_level`);
};

exports.down = async function down(knex) {
  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);

  if (!isPostgres) {
    return;
  }

  await knex.raw(`DROP VIEW IF EXISTS v_stock_health`);
  await knex.raw(`DROP VIEW IF EXISTS v_purchase_finance`);
  await knex.raw(`DROP TABLE IF EXISTS sync_conflicts`);
  await knex.raw(`DROP TABLE IF EXISTS sync_batches`);
  await knex.raw(`DROP TABLE IF EXISTS device_registry`);
};
