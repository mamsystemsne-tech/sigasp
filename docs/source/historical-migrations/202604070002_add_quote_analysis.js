exports.up = async function(knex) {
  const hasQuotes = await knex.schema.hasTable('quotes');
  if (!hasQuotes) {
    await knex.schema.createTable('quotes', function(table) {
      table.increments('id').primary();
      table.integer('organization_id').unsigned().references('id').inTable('organizations').onDelete('CASCADE');
      table.integer('purchase_request_id').unsigned().references('id').inTable('purchase_requests').onDelete('CASCADE');
      table.bigInteger('supplier_id').unsigned().references('id').inTable('suppliers').onDelete('RESTRICT');
      table.string('reference', 60).notNullable().unique();
      table.decimal('total_price', 14, 2).notNullable().defaultTo(0);
      table.integer('lead_time').notNullable();
      table.date('delivery_date');
      table.enum('status', ['DRAFT', 'SUBMITTED', 'AWARDED', 'DECLINED']).defaultTo('SUBMITTED');
      table.text('notes');
      table.bigInteger('created_by').unsigned().references('id').inTable('users').onDelete('SET NULL');
      table.timestamp('awarded_at');
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('updated_at').defaultTo(knex.fn.now());
    });
  }

  const hasQuoteItems = await knex.schema.hasTable('quote_items');
  if (!hasQuoteItems) {
    await knex.schema.createTable('quote_items', function(table) {
      table.increments('id').primary();
      table.integer('quote_id').unsigned().references('id').inTable('quotes').onDelete('CASCADE');
      table.integer('organization_id').unsigned().references('id').inTable('organizations').onDelete('CASCADE');
      table.bigInteger('product_id').unsigned().references('id').inTable('products').onDelete('RESTRICT');
      table.integer('quantity').notNullable();
      table.decimal('unit_price', 14, 2).notNullable().defaultTo(0);
      table.decimal('line_total', 14, 2).notNullable().defaultTo(0);
      table.text('notes');
      table.timestamp('created_at').defaultTo(knex.fn.now());
    });
  }
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('quote_items');
  await knex.schema.dropTableIfExists('quotes');
};
