/**
 * @param {import('knex').Knex} knex
 */
exports.up = async function up(knex) {
  const hasPayments = await knex.schema.hasTable("payments");

  if (!hasPayments) {
    return;
  }

  const hasPurchaseId = await knex.schema.hasColumn("payments", "purchase_id");
  const hasLegacyPurchaseOrderId = await knex.schema.hasColumn("payments", "purchase_order_id");

  if (hasLegacyPurchaseOrderId && !hasPurchaseId) {
    await knex.schema.alterTable("payments", (table) => {
      table.bigInteger("purchase_id");
    });

    const hasPurchaseOrders = await knex.schema.hasTable("purchase_orders");
    const hasPurchases = await knex.schema.hasTable("purchases");

    if (hasPurchaseOrders && hasPurchases) {
      await knex.raw(`
        UPDATE payments AS pay
        SET purchase_id = purchases.id
        FROM purchase_orders
        JOIN purchases ON purchases.reference = purchase_orders.reference
        WHERE pay.purchase_order_id = purchase_orders.id
      `);
    }

    const {
      rows: [unmappedRows]
    } = await knex.raw(`
      SELECT COUNT(*)::int AS count
      FROM payments
      WHERE purchase_order_id IS NOT NULL
        AND purchase_id IS NULL
    `);

    if (Number(unmappedRows?.count || 0) > 0) {
      throw new Error(
        "Impossible de migrer payments.purchase_order_id vers payments.purchase_id automatiquement."
      );
    }

    await knex.raw('ALTER TABLE "payments" DROP CONSTRAINT IF EXISTS "payments_purchase_order_id_fkey"');
    await knex.raw('ALTER TABLE "payments" DROP COLUMN "purchase_order_id"');
    await knex.raw('ALTER TABLE "payments" ALTER COLUMN "purchase_id" SET NOT NULL');
    await knex.raw(`
      ALTER TABLE "payments"
      ADD CONSTRAINT "payments_purchase_id_fkey"
      FOREIGN KEY ("purchase_id") REFERENCES "purchases"("id") ON DELETE CASCADE
    `);
  }

  const hasUpdatedAt = await knex.schema.hasColumn("payments", "updated_at");

  if (!hasUpdatedAt) {
    await knex.schema.alterTable("payments", (table) => {
      table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    });
  }
};

/**
 * @param {import('knex').Knex} knex
 */
exports.down = async function down(knex) {
  const hasPayments = await knex.schema.hasTable("payments");

  if (!hasPayments) {
    return;
  }

  const hasUpdatedAt = await knex.schema.hasColumn("payments", "updated_at");

  if (hasUpdatedAt) {
    await knex.schema.alterTable("payments", (table) => {
      table.dropColumn("updated_at");
    });
  }
};
