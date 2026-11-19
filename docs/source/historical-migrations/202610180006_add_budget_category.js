exports.up = async function up(knex) {
  if (!(await knex.schema.hasTable('budgets'))) return;

  if (!(await knex.schema.hasColumn('budgets', 'category'))) {
    await knex.schema.alterTable('budgets', (table) => table.string('category', 120).nullable());
  }

  await knex('budgets')
    .whereNull('category')
    .update({ category: knex.ref('name') });

  if (['pg', 'postgresql'].includes(knex.client.config.client)) {
    await knex.raw('CREATE INDEX IF NOT EXISTS budgets_tenant_category_period_idx ON budgets (tenant_id, organization_id, category, start_date, end_date)');
  } else {
    await knex.schema.alterTable('budgets', (table) => {
      table.index(['tenant_id', 'organization_id', 'category', 'start_date', 'end_date'], 'budgets_tenant_category_period_idx');
    });
  }
};

exports.down = async function down(knex) {
  if (!(await knex.schema.hasTable('budgets')) || !(await knex.schema.hasColumn('budgets', 'category'))) return;

  const divergent = await knex('budgets')
    .whereNotNull('category')
    .whereRaw('category <> name')
    .first('id');
  if (divergent) {
    throw new Error('Rollback refused: budgets contain category values distinct from name.');
  }

  if (['pg', 'postgresql'].includes(knex.client.config.client)) {
    await knex.raw('DROP INDEX IF EXISTS budgets_tenant_category_period_idx');
  } else {
    await knex.schema.alterTable('budgets', (table) => {
      table.dropIndex(['tenant_id', 'organization_id', 'category', 'start_date', 'end_date'], 'budgets_tenant_category_period_idx');
    });
  }
  await knex.schema.alterTable('budgets', (table) => table.dropColumn('category'));
};
