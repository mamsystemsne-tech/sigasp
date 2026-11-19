/**
 * Migration - 202604040001_add_warehouses_and_transfers.js
 * Ajoute la gestion multi-dépôts et les transferts (Phase 5.1)
 */

exports.up = async function(knex) {
  // ============= WAREHOUSES =============

  // Table des dépôts
  await knex.schema.createTable('warehouses', (table) => {
    table.increments('id').primary();
    table.string('name', 255).notNullable().unique();
    table.string('location', 255).notNullable();
    table.boolean('is_active').defaultTo(true);
    table.timestamps(true, true);
  });

  // Table des emplacements dans les dépôts
  await knex.schema.createTable('warehouse_locations', (table) => {
    table.increments('id').primary();
    table.integer('warehouse_id').unsigned().notNullable();
    table.string('ref', 100).notNullable(); // Référence emplacement (ex: A1-001)
    table.string('zone', 50).notNullable(); // Zone (ex: COLD, DRY, etc)
    table.integer('capacity').unsigned().nullable();
    table.timestamps(true, true);

    table.foreign('warehouse_id').references('id').inTable('warehouses').onDelete('CASCADE');
    table.unique(['warehouse_id', 'ref']);
  });

  // Stock dénormalisé par emplacement
  await knex.schema.createTable('stock_by_location', (table) => {
    table.increments('id').primary();
    table.integer('product_id').unsigned().notNullable();
    table.integer('warehouse_id').unsigned().notNullable();
    table.integer('location_id').unsigned().notNullable();
    table.integer('qty').unsigned().defaultTo(0);
    table.timestamps(true, true);

    table.foreign('product_id').references('id').inTable('products').onDelete('CASCADE');
    table.foreign('warehouse_id').references('id').inTable('warehouses').onDelete('CASCADE');
    table.foreign('location_id').references('id').inTable('warehouse_locations').onDelete('CASCADE');
    table.unique(['product_id', 'warehouse_id', 'location_id']);
  });

  // ============= INTERNAL TRANSFERS =============

  // Transferts internes (même dépôt, entre emplacements)
  await knex.schema.createTable('internal_transfers', (table) => {
    table.increments('id').primary();
    table.integer('warehouse_id').unsigned().notNullable();
    table.integer('from_location_id').unsigned().notNullable();
    table.integer('to_location_id').unsigned().notNullable();
    table.text('reason').nullable();
    table.enum('status', ['pending', 'completed', 'cancelled']).defaultTo('pending');
    table.timestamps(true, true);

    table.foreign('warehouse_id').references('id').inTable('warehouses').onDelete('CASCADE');
    table.foreign('from_location_id').references('id').inTable('warehouse_locations').onDelete('RESTRICT');
    table.foreign('to_location_id').references('id').inTable('warehouse_locations').onDelete('RESTRICT');
  });

  // Articles du transfert interne
  await knex.schema.createTable('internal_transfer_items', (table) => {
    table.increments('id').primary();
    table.integer('transfer_id').unsigned().notNullable();
    table.integer('product_id').unsigned().notNullable();
    table.integer('qty_to_transfer').unsigned().notNullable();
    table.timestamps(true, true);

    table.foreign('transfer_id').references('id').inTable('internal_transfers').onDelete('CASCADE');
    table.foreign('product_id').references('id').inTable('products').onDelete('RESTRICT');
  });

  // ============= WAREHOUSE TRANSFERS =============

  // Transferts inter-dépôts
  await knex.schema.createTable('warehouse_transfers', (table) => {
    table.increments('id').primary();
    table.integer('from_warehouse_id').unsigned().notNullable();
    table.integer('to_warehouse_id').unsigned().notNullable();
    table.text('reason').nullable();
    table.enum('status', ['pending', 'shipped', 'received', 'cancelled']).defaultTo('pending');
    table.timestamp('shipped_at').nullable();
    table.timestamp('received_at').nullable();
    table.timestamps(true, true);

    table.foreign('from_warehouse_id').references('id').inTable('warehouses').onDelete('RESTRICT');
    table.foreign('to_warehouse_id').references('id').inTable('warehouses').onDelete('RESTRICT');
  });

  // Articles du transfert inter-dépôts
  await knex.schema.createTable('warehouse_transfer_items', (table) => {
    table.increments('id').primary();
    table.integer('transfer_id').unsigned().notNullable();
    table.integer('product_id').unsigned().notNullable();
    table.integer('qty_to_transfer').unsigned().notNullable();
    table.timestamps(true, true);

    table.foreign('transfer_id').references('id').inTable('warehouse_transfers').onDelete('CASCADE');
    table.foreign('product_id').references('id').inTable('products').onDelete('RESTRICT');
  });

  // ============= STOCK DISPOSAL =============

  // Demandes d'élimination de stock
  await knex.schema.createTable('stock_disposal_requests', (table) => {
    table.increments('id').primary();
    table.integer('warehouse_id').unsigned().notNullable();
    table.text('reason').nullable();
    table.enum('disposal_type', ['scrap', 'donation', 'return_supplier', 'expired']).notNullable();
    table.enum('status', ['pending', 'approved', 'completed', 'rejected']).defaultTo('pending');
    table.timestamp('approved_at').nullable();
    table.timestamp('completed_at').nullable();
    table.text('rejection_reason').nullable();
    table.timestamps(true, true);

    table.foreign('warehouse_id').references('id').inTable('warehouses').onDelete('RESTRICT');
  });

  // Articles d'élimination
  await knex.schema.createTable('stock_disposal_items', (table) => {
    table.increments('id').primary();
    table.integer('disposal_id').unsigned().notNullable();
    table.integer('product_id').unsigned().notNullable();
    table.integer('qty_to_dispose').unsigned().notNullable();
    table.text('notes').nullable();
    table.timestamps(true, true);

    table.foreign('disposal_id').references('id').inTable('stock_disposal_requests').onDelete('CASCADE');
    table.foreign('product_id').references('id').inTable('products').onDelete('RESTRICT');
  });

  // ============= INDEX =============

  // Index pour les filtres courants
  await knex.schema.table('warehouses', (table) => {
    table.index('is_active');
  });

  await knex.schema.table('warehouse_locations', (table) => {
    table.index('warehouse_id');
    table.index('zone');
  });

  await knex.schema.table('stock_by_location', (table) => {
    table.index('warehouse_id');
    table.index('product_id');
    table.index(['warehouse_id', 'qty']);
  });

  await knex.schema.table('internal_transfers', (table) => {
    table.index('warehouse_id');
    table.index('status');
    table.index('created_at');
  });

  await knex.schema.table('warehouse_transfers', (table) => {
    table.index(['from_warehouse_id', 'status']);
    table.index(['to_warehouse_id', 'status']);
    table.index('status');
    table.index('created_at');
  });

  await knex.schema.table('stock_disposal_requests', (table) => {
    table.index('warehouse_id');
    table.index('status');
    table.index('disposal_type');
    table.index('created_at');
  });
};

exports.down = async function(knex) {
  // Supprimer dans l'ordre inverse des dépendances
  await knex.schema.dropTableIfExists('stock_disposal_items');
  await knex.schema.dropTableIfExists('stock_disposal_requests');
  await knex.schema.dropTableIfExists('warehouse_transfer_items');
  await knex.schema.dropTableIfExists('warehouse_transfers');
  await knex.schema.dropTableIfExists('internal_transfer_items');
  await knex.schema.dropTableIfExists('internal_transfers');
  await knex.schema.dropTableIfExists('stock_by_location');
  await knex.schema.dropTableIfExists('warehouse_locations');
  await knex.schema.dropTableIfExists('warehouses');
};
