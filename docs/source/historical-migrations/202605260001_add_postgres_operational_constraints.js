/**
 * Migration - 202605260001_add_postgres_operational_constraints.js
 * Ajoute les contraintes, colonnes d'operations et index PostgreSQL utiles au plan de rollout.
 */

exports.up = async function up(knex) {
  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);

  if (!isPostgres) {
    return;
  }

  const stockEntriesExists = await knex.schema.hasTable("stock_entries");
  if (stockEntriesExists) {
    const hasWarehouseId = await knex.schema.hasColumn("stock_entries", "warehouse_id");
    const hasMovementId = await knex.schema.hasColumn("stock_entries", "movement_id");

    if (!hasWarehouseId || !hasMovementId) {
      await knex.schema.alterTable("stock_entries", (table) => {
        if (!hasWarehouseId) {
          table.integer("warehouse_id").unsigned().nullable();
        }

        if (!hasMovementId) {
          table.uuid("movement_id").nullable();
        }

        if (!hasWarehouseId) {
          table.foreign("warehouse_id").references("id").inTable("warehouses").onDelete("SET NULL");
        }

        if (!hasMovementId) {
          table.unique("movement_id");
        }
      });
    }

    await knex.raw(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_constraint
          WHERE conname = 'stock_entries_quantity_positive'
        ) THEN
          ALTER TABLE "stock_entries"
          ADD CONSTRAINT stock_entries_quantity_positive CHECK (quantity > 0);
        END IF;
      END $$;
    `);
    await knex.raw(`CREATE INDEX IF NOT EXISTS stock_entries_product_created_idx ON stock_entries (product_id, created_at DESC)`);
    await knex.raw(`CREATE INDEX IF NOT EXISTS stock_entries_warehouse_created_idx ON stock_entries (warehouse_id, created_at DESC)`);
    await knex.raw(`CREATE INDEX IF NOT EXISTS stock_entries_operation_created_idx ON stock_entries (operation, created_at DESC)`);
    await knex.raw(`CREATE INDEX IF NOT EXISTS stock_entries_tenant_org_created_idx ON stock_entries (tenant_id, organization_id, created_at DESC)`);
  }

  const productsExists = await knex.schema.hasTable("products");
  if (productsExists) {
    await knex.raw(`CREATE INDEX IF NOT EXISTS products_tenant_org_updated_idx ON products (tenant_id, organization_id, updated_at DESC)`);
    await knex.raw(`CREATE INDEX IF NOT EXISTS products_sku_idx ON products (sku)`);
  }

  const purchasesExists = await knex.schema.hasTable("purchases");
  if (purchasesExists) {
    await knex.raw(`CREATE INDEX IF NOT EXISTS purchases_tenant_org_status_idx ON purchases (tenant_id, organization_id, status, created_at DESC)`);
  }

  const purchaseItemsExists = await knex.schema.hasTable("purchase_items");
  if (purchaseItemsExists) {
    await knex.raw(`CREATE INDEX IF NOT EXISTS purchase_items_tenant_org_product_idx ON purchase_items (tenant_id, organization_id, product_id, created_at DESC)`);
  }

  const paymentsExists = await knex.schema.hasTable("payments");
  if (paymentsExists) {
    await knex.raw(`CREATE INDEX IF NOT EXISTS payments_tenant_org_purchase_idx ON payments (tenant_id, organization_id, purchase_id, created_at DESC)`);
  }

  const syncLogsExists = await knex.schema.hasTable("sync_logs");
  if (syncLogsExists) {
    await knex.raw(`CREATE INDEX IF NOT EXISTS sync_logs_tenant_org_operation_idx ON sync_logs (tenant_id, organization_id, applied, last_attempt_at DESC)`);
  }
};

exports.down = async function down(knex) {
  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);

  if (!isPostgres) {
    return;
  }

  await knex.raw(`DROP INDEX IF EXISTS sync_logs_tenant_org_operation_idx`);
  await knex.raw(`DROP INDEX IF EXISTS payments_tenant_org_purchase_idx`);
  await knex.raw(`DROP INDEX IF EXISTS purchase_items_tenant_org_product_idx`);
  await knex.raw(`DROP INDEX IF EXISTS purchases_tenant_org_status_idx`);
  await knex.raw(`DROP INDEX IF EXISTS products_sku_idx`);
  await knex.raw(`DROP INDEX IF EXISTS products_tenant_org_updated_idx`);
  await knex.raw(`DROP INDEX IF EXISTS stock_entries_tenant_org_created_idx`);
  await knex.raw(`DROP INDEX IF EXISTS stock_entries_operation_created_idx`);
  await knex.raw(`DROP INDEX IF EXISTS stock_entries_warehouse_created_idx`);
  await knex.raw(`DROP INDEX IF EXISTS stock_entries_product_created_idx`);

  const stockEntriesExists = await knex.schema.hasTable("stock_entries");
  if (stockEntriesExists) {
    await knex.raw(`ALTER TABLE "stock_entries" DROP CONSTRAINT IF EXISTS stock_entries_quantity_positive`);
    await knex.raw(`ALTER TABLE "stock_entries" DROP CONSTRAINT IF EXISTS stock_entries_movement_id_unique`);
    await knex.raw(`ALTER TABLE "stock_entries" DROP CONSTRAINT IF EXISTS stock_entries_warehouse_id_foreign`);
    await knex.raw(`ALTER TABLE "stock_entries" DROP COLUMN IF EXISTS movement_id`);
    await knex.raw(`ALTER TABLE "stock_entries" DROP COLUMN IF EXISTS warehouse_id`);
  }
};
