const TABLES = ['product_service_capabilities', 'product_channels'];

exports.up = async function up(knex) {
  for (const tableName of TABLES) {
    if (!(await knex.schema.hasTable(tableName)) || await knex.schema.hasColumn(tableName, 'deleted_at')) continue;
    await knex.schema.alterTable(tableName, (table) => {
      table.timestamp('deleted_at', { useTz: true }).nullable();
    });
  }
};

exports.down = async function down(knex) {
  for (const tableName of [...TABLES].reverse()) {
    if (!(await knex.schema.hasTable(tableName)) || !(await knex.schema.hasColumn(tableName, 'deleted_at'))) continue;
    const [{ count }] = await knex(tableName).whereNotNull('deleted_at').count('* as count');
    if (Number(count) > 0) {
      throw new Error(`Rollback refused: ${tableName} contains tombstoned relations.`);
    }
    await knex.schema.alterTable(tableName, (table) => table.dropColumn('deleted_at'));
  }
};
