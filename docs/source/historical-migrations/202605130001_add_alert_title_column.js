exports.up = async function (knex) {
  const hasAlertsTable = await knex.schema.hasTable('alerts');
  if (!hasAlertsTable) {
    return;
  }

  const hasTitle = await knex.schema.hasColumn('alerts', 'title');
  if (hasTitle) {
    return;
  }

  await knex.schema.alterTable('alerts', (table) => {
    table.string('title', 255).nullable();
  });

  // Utiliser SUBSTR pour SQLite et LEFT pour PostgreSQL
  const isPostgres = knex.client.config.client === 'pg' || knex.client.config.client === 'postgresql';
  const titleExpression = isPostgres ? 'LEFT(message, 255)' : 'SUBSTR(message, 1, 255)';

  await knex.raw(`
    UPDATE alerts
    SET title = ${titleExpression}
    WHERE title IS NULL
  `);

  await knex.raw(`
    ALTER TABLE alerts
    ALTER COLUMN title SET NOT NULL
  `);
};

exports.down = async function (knex) {
  const hasAlertsTable = await knex.schema.hasTable('alerts');
  if (!hasAlertsTable) {
    return;
  }

  const hasTitle = await knex.schema.hasColumn('alerts', 'title');
  if (!hasTitle) {
    return;
  }

  await knex.schema.alterTable('alerts', (table) => {
    table.dropColumn('title');
  });
};
