/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function(knex) {
  const hasAlertsTable = await knex.schema.hasTable('alerts');
  if (!hasAlertsTable) {
    return;
  }

  const client = knex.client.config.client;
  const isSqlite = client === 'better-sqlite3' || client === 'sqlite3';

  if (!(await knex.schema.hasColumn('alerts', 'title'))) {
    await knex.schema.alterTable('alerts', (table) => {
      table.string('title', 255).nullable();
    });
  }

  if (!(await knex.schema.hasColumn('alerts', 'related_entity_id'))) {
    await knex.schema.alterTable('alerts', (table) => {
      table.integer('related_entity_id').nullable();
    });
  }

  if (!(await knex.schema.hasColumn('alerts', 'related_entity_type'))) {
    await knex.schema.alterTable('alerts', (table) => {
      table.string('related_entity_type').nullable();
    });
  }

  if (!(await knex.schema.hasColumn('alerts', 'metadata'))) {
    await knex.schema.alterTable('alerts', (table) => {
      if (isSqlite) {
        table.json('metadata').defaultTo('{}');
      } else {
        table.jsonb('metadata').defaultTo('{}');
      }
    });
  }

  if (!(await knex.schema.hasColumn('alerts', 'acknowledged_at'))) {
    await knex.schema.alterTable('alerts', (table) => {
      table.timestamp('acknowledged_at').nullable();
    });
  }

  if (!(await knex.schema.hasColumn('alerts', 'acknowledged_by'))) {
    await knex.schema.alterTable('alerts', (table) => {
      table.integer('acknowledged_by').nullable();
      table.foreign('acknowledged_by').references('id').inTable('users').onDelete('SET NULL');
    });
  }

  if (await knex.schema.hasColumn('alerts', 'status')) {
    if (client === 'pg') {
      await knex.raw(`ALTER TABLE alerts ALTER COLUMN status TYPE VARCHAR(50) USING status::text`);
    } else {
      await knex.schema.alterTable('alerts', (table) => {
        table.string('status', 50).notNullable().defaultTo('ACTIVE').alter();
      });
    }
  }

  if (await knex.schema.hasColumn('alerts', 'type')) {
    if (client === 'pg') {
      await knex.raw(`ALTER TABLE alerts ALTER COLUMN type TYPE VARCHAR(100) USING type::text`);
    } else {
      await knex.schema.alterTable('alerts', (table) => {
        table.string('type', 100).notNullable().alter();
      });
    }
  }
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function(knex) {
  const hasAlertsTable = await knex.schema.hasTable('alerts');
  if (!hasAlertsTable) {
    return;
  }

  if (await knex.schema.hasColumn('alerts', 'acknowledged_by')) {
    await knex.schema.alterTable('alerts', (table) => {
      table.dropColumn('acknowledged_by');
    });
  }

  if (await knex.schema.hasColumn('alerts', 'acknowledged_at')) {
    await knex.schema.alterTable('alerts', (table) => {
      table.dropColumn('acknowledged_at');
    });
  }

  if (await knex.schema.hasColumn('alerts', 'metadata')) {
    await knex.schema.alterTable('alerts', (table) => {
      table.dropColumn('metadata');
    });
  }

  if (await knex.schema.hasColumn('alerts', 'related_entity_type')) {
    await knex.schema.alterTable('alerts', (table) => {
      table.dropColumn('related_entity_type');
    });
  }

  if (await knex.schema.hasColumn('alerts', 'related_entity_id')) {
    await knex.schema.alterTable('alerts', (table) => {
      table.dropColumn('related_entity_id');
    });
  }

  if (await knex.schema.hasColumn('alerts', 'title')) {
    await knex.schema.alterTable('alerts', (table) => {
      table.dropColumn('title');
    });
  }
};
