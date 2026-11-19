exports.up = async function up(knex) {
  if (!(await knex.schema.hasTable('purchases')) || await knex.schema.hasColumn('purchases', 'deleted_at')) {
    return;
  }

  await knex.schema.alterTable('purchases', (table) => {
    table.timestamp('deleted_at', { useTz: true }).nullable();
  });
};

exports.down = async function down(knex) {
  if (!(await knex.schema.hasTable('purchases')) || !(await knex.schema.hasColumn('purchases', 'deleted_at'))) {
    return;
  }

  const [{ count }] = await knex('purchases').whereNotNull('deleted_at').count('* as count');
  if (Number(count) > 0) {
    throw new Error('Rollback refused: purchases contains tombstoned records.');
  }

  await knex.schema.alterTable('purchases', (table) => {
    table.dropColumn('deleted_at');
  });
};
