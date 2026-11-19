/**
 * @param {import('knex').Knex} knex
 */
exports.up = async function up(knex) {
  async function createTableIfMissing(tableName, callback) {
    const exists = await knex.schema.hasTable(tableName);
    if (!exists) {
      await knex.schema.createTable(tableName, callback);
    }
  }

  if (knex.client.config.client === 'pg') {
    // no-op for now; states are free-form strings
  }

  await createTableIfMissing('workflow_definitions', (table) => {
    table.bigIncrements('id').primary();
    table.string('name').notNullable();
    table.text('description');
    if (knex.client.config.client === 'pg') {
      table.jsonb('metadata').notNullable().defaultTo('{}');
    } else {
      table.json('metadata').notNullable().defaultTo('{}');
    }
    table.bigInteger('created_by').references('id').inTable('users').onDelete('SET NULL');
    table.timestamps(true, true);
  });

  await createTableIfMissing('workflow_steps', (table) => {
    table.bigIncrements('id').primary();
    table.bigInteger('definition_id').notNullable().references('id').inTable('workflow_definitions').onDelete('CASCADE');
    table.string('name').notNullable();
    table.integer('ordinal').notNullable().defaultTo(0);
    table.timestamps(true, true);
  });

  await createTableIfMissing('workflow_transitions', (table) => {
    table.bigIncrements('id').primary();
    table.bigInteger('definition_id').notNullable().references('id').inTable('workflow_definitions').onDelete('CASCADE');
    table.string('from_state').notNullable();
    table.string('to_state').notNullable();
    if (knex.client.config.client === 'pg') {
      table.jsonb('guard').notNullable().defaultTo('{}');
    } else {
      table.json('guard').notNullable().defaultTo('{}');
    }
    table.bigInteger('created_by').references('id').inTable('users').onDelete('SET NULL');
    table.timestamps(true, true);
  });

  await createTableIfMissing('workflow_instances', (table) => {
    table.bigIncrements('id').primary();
    table.bigInteger('definition_id').notNullable().references('id').inTable('workflow_definitions').onDelete('CASCADE');
    table.string('state').notNullable().defaultTo('Draft');
    if (knex.client.config.client === 'pg') {
      table.jsonb('data').notNullable().defaultTo('{}');
    } else {
      table.json('data').notNullable().defaultTo('{}');
    }
    table.bigInteger('created_by').references('id').inTable('users').onDelete('SET NULL');
    table.bigInteger('updated_by').references('id').inTable('users').onDelete('SET NULL');
    table.timestamps(true, true);
  });

  await createTableIfMissing('workflow_actions', (table) => {
    table.bigIncrements('id').primary();
    table.bigInteger('instance_id').notNullable().references('id').inTable('workflow_instances').onDelete('CASCADE');
    table.string('from_state').notNullable();
    table.string('to_state').notNullable();
    table.bigInteger('by').references('id').inTable('users').onDelete('SET NULL');
    table.text('reason');
    if (knex.client.config.client === 'pg') {
      table.jsonb('metadata').notNullable().defaultTo('{}');
    } else {
      table.json('metadata').notNullable().defaultTo('{}');
    }
    table.timestamps(true, true);
  });

  await createTableIfMissing('workflow_history', (table) => {
    table.bigIncrements('id').primary();
    table.bigInteger('instance_id').notNullable().references('id').inTable('workflow_instances').onDelete('CASCADE');
    table.bigInteger('action_id').references('id').inTable('workflow_actions').onDelete('SET NULL');
    if (knex.client.config.client === 'pg') {
      table.jsonb('snapshot').notNullable().defaultTo('{}');
    } else {
      table.json('snapshot').notNullable().defaultTo('{}');
    }
    table.timestamp('logged_at').notNullable().defaultTo(knex.fn.now());
  });

  await createTableIfMissing('workflow_assignments', (table) => {
    table.bigIncrements('id').primary();
    table.bigInteger('instance_id').notNullable().references('id').inTable('workflow_instances').onDelete('CASCADE');
    table.bigInteger('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('role').notNullable();
    table.boolean('active').notNullable().defaultTo(true);
    table.timestamp('assigned_at').notNullable().defaultTo(knex.fn.now());
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('workflow_assignments');
  await knex.schema.dropTableIfExists('workflow_history');
  await knex.schema.dropTableIfExists('workflow_actions');
  await knex.schema.dropTableIfExists('workflow_instances');
  await knex.schema.dropTableIfExists('workflow_transitions');
  await knex.schema.dropTableIfExists('workflow_steps');
  await knex.schema.dropTableIfExists('workflow_definitions');
};
