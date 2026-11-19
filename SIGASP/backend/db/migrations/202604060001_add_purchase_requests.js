exports.up = async function(knex) {
  const hasPurchaseRequests = await knex.schema.hasTable('purchase_requests');
  if (!hasPurchaseRequests) {
    await knex.schema.createTable('purchase_requests', function(table) {
      table.increments('id').primary();
      table.integer('organization_id').unsigned().references('id').inTable('organizations');
      table.string('reference', 50).unique().notNullable();
      table.string('title', 255).notNullable();
      table.text('description');
      table.integer('requester_id').unsigned().references('id').inTable('users');
      table.enum('priority', ['LOW', 'NORMAL', 'HIGH', 'URGENT']).defaultTo('NORMAL');
      table.enum('status', ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'EXPIRED', 'CONVERTED']).defaultTo('DRAFT');
      table.decimal('total_estimated_amount', 12, 2);
      table.string('currency', 3).defaultTo('EUR');
      table.date('required_date');
      table.date('expiry_date');
      table.text('notes');
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('updated_at').defaultTo(knex.fn.now());
    });
  }

  const hasPurchaseRequestItems = await knex.schema.hasTable('purchase_request_items');
  if (!hasPurchaseRequestItems) {
    await knex.schema.createTable('purchase_request_items', function(table) {
      table.increments('id').primary();
      table.integer('purchase_request_id').unsigned().references('id').inTable('purchase_requests').onDelete('CASCADE');
      table.integer('product_id').unsigned().references('id').inTable('products');
      table.text('description').notNullable();
      table.decimal('quantity', 10, 2).notNullable();
      table.string('unit', 20).defaultTo('PIECE');
      table.decimal('estimated_unit_price', 10, 2);
      table.decimal('estimated_total', 12, 2);
      table.jsonb('specifications');
      table.timestamp('created_at').defaultTo(knex.fn.now());
    });
  }

  const hasPurchaseRequestSuppliers = await knex.schema.hasTable('purchase_request_suppliers');
  if (!hasPurchaseRequestSuppliers) {
    await knex.schema.createTable('purchase_request_suppliers', function(table) {
      table.increments('id').primary();
      table.integer('purchase_request_id').unsigned().references('id').inTable('purchase_requests').onDelete('CASCADE');
      table.integer('supplier_id').unsigned().references('id').inTable('suppliers');
      table.timestamp('invited_at').defaultTo(knex.fn.now());
      table.timestamp('responded_at').nullable();
      table.enum('response_status', ['PENDING', 'RESPONDED', 'DECLINED', 'NO_RESPONSE']).defaultTo('PENDING');
    });
  }

  const hasPurchaseRequestApprovals = await knex.schema.hasTable('purchase_request_approvals');
  if (!hasPurchaseRequestApprovals) {
    await knex.schema.createTable('purchase_request_approvals', function(table) {
      table.increments('id').primary();
      table.integer('purchase_request_id').unsigned().references('id').inTable('purchase_requests').onDelete('CASCADE');
      table.integer('approver_id').unsigned().references('id').inTable('users');
      table.integer('level').notNullable();
      table.enum('status', ['PENDING', 'APPROVED', 'REJECTED']).defaultTo('PENDING');
      table.text('comments');
      table.timestamp('approved_at').nullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());
    });
  }
};

exports.down = function(knex) {
  return knex.schema
    .dropTableIfExists('purchase_request_approvals')
    .dropTableIfExists('purchase_request_suppliers')
    .dropTableIfExists('purchase_request_items')
    .dropTableIfExists('purchase_requests');
};