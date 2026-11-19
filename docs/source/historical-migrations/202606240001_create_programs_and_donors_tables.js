const isPostgres = (knex) => ['pg', 'postgresql'].includes(knex.client.config.client);

async function createTableIfMissing(knex, tableName, callback) {
  const exists = await knex.schema.hasTable(tableName);
  if (!exists) {
    await knex.schema.createTable(tableName, callback);
  }
}

exports.up = async function up(knex) {
  await createTableIfMissing(knex, 'funding_sources', (table) => {
    table.increments('id').primary();
    if (isPostgres(knex)) {
      table.uuid('tenant_id').notNullable();
    } else {
      table.string('tenant_id', 36).notNullable();
    }
    table.integer('organization_id').unsigned().notNullable();
    table.string('name', 255).notNullable();
    table.text('description').nullable();
    table.string('type', 100).nullable();
    table.enum('status', ['ACTIVE', 'INACTIVE', 'RETIRED']).defaultTo('ACTIVE');
    table.integer('created_by').unsigned().nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index(['tenant_id']);
    table.index(['organization_id']);
    table.index(['name']);
  });

  await createTableIfMissing(knex, 'implementing_partners', (table) => {
    table.increments('id').primary();
    if (isPostgres(knex)) {
      table.uuid('tenant_id').notNullable();
    } else {
      table.string('tenant_id', 36).notNullable();
    }
    table.integer('organization_id').unsigned().notNullable();
    table.string('name', 255).notNullable();
    table.text('contact_info').nullable();
    table.string('status', 50).defaultTo('ACTIVE');
    table.integer('created_by').unsigned().nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index(['tenant_id']);
    table.index(['organization_id']);
    table.index(['name']);
  });

  await createTableIfMissing(knex, 'programs', (table) => {
    table.increments('id').primary();
    if (isPostgres(knex)) {
      table.uuid('tenant_id').notNullable();
    } else {
      table.string('tenant_id', 36).notNullable();
    }
    table.integer('organization_id').unsigned().notNullable();
    table.string('name', 255).notNullable();
    table.text('description').nullable();
    table.date('start_date').nullable();
    table.date('end_date').nullable();
    table.string('status', 50).defaultTo('PLANNED');
    table.integer('funding_source_id').unsigned().nullable();
    table.integer('implementing_partner_id').unsigned().nullable();
    table.integer('created_by').unsigned().nullable();
    table.integer('updated_by').unsigned().nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('funding_source_id').references('id').inTable('funding_sources').onDelete('SET NULL');
    table.foreign('implementing_partner_id').references('id').inTable('implementing_partners').onDelete('SET NULL');
    table.index(['tenant_id']);
    table.index(['organization_id']);
    table.index(['status']);
  });

  await createTableIfMissing(knex, 'program_activities', (table) => {
    table.increments('id').primary();
    if (isPostgres(knex)) {
      table.uuid('tenant_id').notNullable();
    } else {
      table.string('tenant_id', 36).notNullable();
    }
    table.integer('organization_id').unsigned().notNullable();
    table.integer('program_id').unsigned().notNullable();
    table.string('name', 255).notNullable();
    table.text('description').nullable();
    table.date('start_date').nullable();
    table.date('end_date').nullable();
    table.string('status', 50).defaultTo('PLANNED');
    table.integer('assigned_to').unsigned().nullable();
    table.integer('created_by').unsigned().nullable();
    table.integer('updated_by').unsigned().nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('program_id').references('id').inTable('programs').onDelete('CASCADE');
    table.foreign('assigned_to').references('id').inTable('users').onDelete('SET NULL');
    table.index(['tenant_id']);
    table.index(['organization_id']);
    table.index(['program_id']);
    table.index(['status']);
  });

  await createTableIfMissing(knex, 'donors', (table) => {
    table.increments('id').primary();
    if (isPostgres(knex)) {
      table.uuid('tenant_id').notNullable();
    } else {
      table.string('tenant_id', 36).notNullable();
    }
    table.integer('organization_id').unsigned().notNullable();
    table.string('name', 255).notNullable();
    table.string('type', 100).notNullable().defaultTo('OTHER');
    table.string('country', 100).nullable();
    table.string('status', 50).defaultTo('ACTIVE');
    table.string('website', 255).nullable();
    table.string('contact_email', 255).nullable();
    table.string('contact_phone', 50).nullable();
    table.integer('created_by').unsigned().nullable();
    table.integer('updated_by').unsigned().nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index(['tenant_id']);
    table.index(['organization_id']);
    table.index(['name']);
    table.index(['status']);
  });

  await createTableIfMissing(knex, 'grants', (table) => {
    table.increments('id').primary();
    if (isPostgres(knex)) {
      table.uuid('tenant_id').notNullable();
    } else {
      table.string('tenant_id', 36).notNullable();
    }
    table.integer('organization_id').unsigned().notNullable();
    table.integer('program_id').unsigned().nullable();
    table.integer('donor_id').unsigned().nullable();
    table.string('reference', 150).nullable();
    table.string('title', 255).notNullable();
    table.decimal('amount', 15, 2).notNullable().defaultTo(0);
    table.string('currency', 10).notNullable().defaultTo('USD');
    table.date('start_date').nullable();
    table.date('end_date').nullable();
    table.string('status', 50).defaultTo('OPEN');
    table.integer('created_by').unsigned().nullable();
    table.integer('updated_by').unsigned().nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('program_id').references('id').inTable('programs').onDelete('SET NULL');
    table.foreign('donor_id').references('id').inTable('donors').onDelete('SET NULL');
    table.index(['tenant_id']);
    table.index(['organization_id']);
    table.index(['program_id']);
    table.index(['donor_id']);
    table.index(['status']);
  });

  await createTableIfMissing(knex, 'grant_allocations', (table) => {
    table.increments('id').primary();
    if (isPostgres(knex)) {
      table.uuid('tenant_id').notNullable();
    } else {
      table.string('tenant_id', 36).notNullable();
    }
    table.integer('organization_id').unsigned().notNullable();
    table.integer('grant_id').unsigned().notNullable();
    table.integer('activity_id').unsigned().notNullable();
    table.decimal('amount', 15, 2).notNullable().defaultTo(0);
    table.string('currency', 10).notNullable().defaultTo('USD');
    table.text('notes').nullable();
    table.integer('created_by').unsigned().nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('grant_id').references('id').inTable('grants').onDelete('CASCADE');
    table.foreign('activity_id').references('id').inTable('program_activities').onDelete('CASCADE');
    table.index(['tenant_id']);
    table.index(['organization_id']);
    table.index(['grant_id']);
    table.index(['activity_id']);
  });


  await createTableIfMissing(knex, 'donor_contacts', (table) => {
    table.increments('id').primary();
    if (isPostgres(knex)) {
      table.uuid('tenant_id').notNullable();
    } else {
      table.string('tenant_id', 36).notNullable();
    }
    table.integer('organization_id').unsigned().notNullable();
    table.integer('donor_id').unsigned().notNullable();
    table.string('name', 255).notNullable();
    table.string('email', 255).nullable();
    table.string('phone', 50).nullable();
    table.string('role', 100).nullable();
    table.text('notes').nullable();
    table.integer('created_by').unsigned().nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('donor_id').references('id').inTable('donors').onDelete('CASCADE');
    table.index(['tenant_id']);
    table.index(['organization_id']);
    table.index(['donor_id']);
  });

  await createTableIfMissing(knex, 'funding_agreements', (table) => {
    table.increments('id').primary();
    if (isPostgres(knex)) {
      table.uuid('tenant_id').notNullable();
    } else {
      table.string('tenant_id', 36).notNullable();
    }
    table.integer('organization_id').unsigned().notNullable();
    table.integer('donor_id').unsigned().notNullable();
    table.string('reference', 150).nullable();
    table.string('title', 255).notNullable();
    table.decimal('amount', 15, 2).notNullable().defaultTo(0);
    table.string('currency', 10).notNullable().defaultTo('USD');
    table.date('start_date').nullable();
    table.date('end_date').nullable();
    table.string('status', 50).defaultTo('ACTIVE');
    table.text('terms').nullable();
    table.integer('created_by').unsigned().nullable();
    table.integer('updated_by').unsigned().nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('donor_id').references('id').inTable('donors').onDelete('CASCADE');
    table.index(['tenant_id']);
    table.index(['organization_id']);
    table.index(['donor_id']);
    table.index(['status']);
  });

  await createTableIfMissing(knex, 'grant_periods', (table) => {
    table.increments('id').primary();
    if (isPostgres(knex)) {
      table.uuid('tenant_id').notNullable();
    } else {
      table.string('tenant_id', 36).notNullable();
    }
    table.integer('organization_id').unsigned().notNullable();
    table.integer('grant_id').unsigned().notNullable();
    table.date('start_date').notNullable();
    table.date('end_date').notNullable();
    table.decimal('amount', 15, 2).notNullable().defaultTo(0);
    table.string('status', 50).defaultTo('SCHEDULED');
    table.integer('created_by').unsigned().nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('grant_id').references('id').inTable('grants').onDelete('CASCADE');
    table.index(['tenant_id']);
    table.index(['organization_id']);
    table.index(['grant_id']);
    table.index(['status']);
  });

  await createTableIfMissing(knex, 'donor_reports', (table) => {
    table.increments('id').primary();
    if (isPostgres(knex)) {
      table.uuid('tenant_id').notNullable();
    } else {
      table.string('tenant_id', 36).notNullable();
    }
    table.integer('organization_id').unsigned().notNullable();
    table.integer('donor_id').unsigned().notNullable();
    table.integer('agreement_id').unsigned().nullable();
    table.string('title', 255).notNullable();
    table.date('due_date').nullable();
    table.date('submitted_date').nullable();
    table.string('status', 50).defaultTo('PENDING');
    table.string('file_url', 500).nullable();
    table.text('notes').nullable();
    table.integer('created_by').unsigned().nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('donor_id').references('id').inTable('donors').onDelete('CASCADE');
    table.foreign('agreement_id').references('id').inTable('funding_agreements').onDelete('SET NULL');
    table.index(['tenant_id']);
    table.index(['organization_id']);
    table.index(['donor_id']);
    table.index(['status']);
  });

  await createTableIfMissing(knex, 'donor_requirements', (table) => {
    table.increments('id').primary();
    if (isPostgres(knex)) {
      table.uuid('tenant_id').notNullable();
    } else {
      table.string('tenant_id', 36).notNullable();
    }
    table.integer('organization_id').unsigned().notNullable();
    table.integer('donor_id').unsigned().notNullable();
    table.integer('agreement_id').unsigned().nullable();
    table.text('requirement').notNullable();
    table.date('due_date').nullable();
    table.string('status', 50).defaultTo('OPEN');
    table.text('notes').nullable();
    table.integer('created_by').unsigned().nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.foreign('donor_id').references('id').inTable('donors').onDelete('CASCADE');
    table.foreign('agreement_id').references('id').inTable('funding_agreements').onDelete('SET NULL');
    table.index(['tenant_id']);
    table.index(['organization_id']);
    table.index(['donor_id']);
    table.index(['status']);
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('donor_requirements');
  await knex.schema.dropTableIfExists('donor_reports');
  await knex.schema.dropTableIfExists('grant_periods');
  await knex.schema.dropTableIfExists('funding_agreements');
  await knex.schema.dropTableIfExists('donor_contacts');
  await knex.schema.dropTableIfExists('donors');
  await knex.schema.dropTableIfExists('grant_allocations');
  await knex.schema.dropTableIfExists('grants');
  await knex.schema.dropTableIfExists('program_activities');
  await knex.schema.dropTableIfExists('programs');
  await knex.schema.dropTableIfExists('implementing_partners');
  await knex.schema.dropTableIfExists('funding_sources');
};
