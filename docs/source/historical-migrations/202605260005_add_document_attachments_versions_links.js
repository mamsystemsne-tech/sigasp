exports.up = async function up(knex) {
  await knex.schema.createTable('document_attachments', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.integer('tenant_id').unsigned().nullable();
    table.integer('document_id').unsigned().notNullable();
    table.string('name', 255).notNullable();
    table.string('original_name', 255).notNullable();
    table.string('mime_type', 100).notNullable();
    table.bigInteger('size_bytes').notNullable();
    table.string('file_path').notNullable();
    table.string('file_url').nullable();
    table.jsonb('metadata').notNullable().defaultTo('{}');
    table.string('status', 30).notNullable().defaultTo('UPLOADED');
    table.integer('uploaded_by').unsigned().nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    table.index(['organization_id', 'document_id']);
  });

  await knex.schema.createTable('document_versions', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.integer('tenant_id').unsigned().nullable();
    table.integer('document_id').unsigned().notNullable();
    table.integer('version_number').unsigned().notNullable();
    table.string('change_summary', 1024).nullable();
    table.string('file_path').nullable();
    table.string('file_url').nullable();
    table.jsonb('metadata').notNullable().defaultTo('{}');
    table.integer('created_by').unsigned().nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.index(['organization_id', 'document_id']);
  });

  await knex.schema.createTable('document_links', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.integer('tenant_id').unsigned().nullable();
    table.integer('source_document_id').unsigned().notNullable();
    table.integer('target_document_id').unsigned().notNullable();
    table.string('relation_type', 100).notNullable();
    table.integer('created_by').unsigned().nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.index(['organization_id', 'source_document_id']);
    table.index(['organization_id', 'target_document_id']);
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('document_links');
  await knex.schema.dropTableIfExists('document_versions');
  await knex.schema.dropTableIfExists('document_attachments');
};
