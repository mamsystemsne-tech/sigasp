const TABLES = ['purchase_items', 'quote_items', 'purchase_request_items'];

exports.up = async function up(knex) {
  for (const tableName of TABLES) {
    if (!(await knex.schema.hasTable(tableName))) continue;

    const hasDeletedAt = await knex.schema.hasColumn(tableName, 'deleted_at');
    if (!hasDeletedAt) {
      await knex.schema.alterTable(tableName, (table) => {
        if (!hasDeletedAt) table.timestamp('deleted_at', { useTz: true }).nullable();
      });
    }
  }
};

exports.down = async function down(knex) {
  for (const tableName of [...TABLES].reverse()) {
    if (!(await knex.schema.hasTable(tableName))) continue;

    if (await knex.schema.hasColumn(tableName, 'deleted_at')) {
      const [{ count }] = await knex(tableName).whereNotNull('deleted_at').count('* as count');
      if (Number(count) > 0) {
        throw new Error(`Rollback refused: ${tableName} contains tombstoned line items.`);
      }
    }

    const hasDeletedAt = await knex.schema.hasColumn(tableName, 'deleted_at');
    if (hasDeletedAt) {
      await knex.schema.alterTable(tableName, (table) => {
        table.dropColumn('deleted_at');
      });
    }
  }
};
