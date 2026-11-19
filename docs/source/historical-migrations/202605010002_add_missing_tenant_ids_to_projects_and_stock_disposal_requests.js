exports.up = async function (knex) {
  const tablesToFix = ['projects', 'stock_disposal_requests'];

  for (const tableName of tablesToFix) {
    const exists = await knex.schema.hasTable(tableName);
    if (!exists) {
      continue;
    }

    const hasTenantColumn = await knex.schema.hasColumn(tableName, 'tenant_id');
    if (!hasTenantColumn) {
      await knex.schema.alterTable(tableName, (table) => {
        table.uuid('tenant_id').nullable();
      });
    }

    await knex.raw(`
      UPDATE "${tableName}" AS t
      SET tenant_id = o.tenant_id
      FROM organizations o
      WHERE t.organization_id = o.id
        AND t.tenant_id IS NULL
    `);

    await knex.schema.alterTable(tableName, (table) => {
      table.uuid('tenant_id').notNullable().alter();
    });
  }
};

exports.down = async function (knex) {
  const tablesToFix = ['projects', 'stock_disposal_requests'];

  for (const tableName of tablesToFix) {
    const exists = await knex.schema.hasTable(tableName);
    if (!exists) {
      continue;
    }

    const hasTenantColumn = await knex.schema.hasColumn(tableName, 'tenant_id');
    if (hasTenantColumn) {
      await knex.schema.alterTable(tableName, (table) => {
        table.dropColumn('tenant_id');
      });
    }
  }
};
