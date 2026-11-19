/**
 * Migration: Backfill V5 Tenant Isolation Standard Fields
 *
 * Adds missing fields to legacy tables for consistent V5 standard:
 * - sync_status: Current synchronization state
 * - audit_version: Optimistic locking version
 * - workflow_instance_id: Reference to workflow state machine
 *
 * Affected tables: products, purchases, stock_entries, stock_movements
 * Compatibility: PostgreSQL + SQLite
 */

exports.up = async function up(knex) {
  // Helper to conditionally add column
  async function addColumnIfMissing(tableName, columnName, callback) {
    const hasColumn = await knex.schema.hasColumn(tableName, columnName);
    if (!hasColumn) {
      await knex.schema.alterTable(tableName, callback);
    }
  }

  // Create ENUM for sync_status if using PostgreSQL
  if (knex.client.config.client === 'pg') {
    await knex.raw(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'sync_status_enum') THEN
          CREATE TYPE sync_status_enum AS ENUM ('SYNCED', 'PENDING', 'FAILED', 'CONFLICT');
        END IF;
      END $$;
    `);
  }

  // Add fields to products table
  await addColumnIfMissing('products', 'sync_status', (table) => {
    if (knex.client.config.client === 'pg') {
      table.specificType('sync_status', 'sync_status_enum').notNullable().defaultTo('SYNCED');
    } else {
      table.string('sync_status', 20).notNullable().defaultTo('SYNCED');
    }
  });

  await addColumnIfMissing('products', 'audit_version', (table) => {
    table.integer('audit_version').notNullable().defaultTo(1);
  });

  await addColumnIfMissing('products', 'workflow_instance_id', (table) => {
    table.integer('workflow_instance_id').nullable().references('id').inTable('workflow_instances').onDelete('SET NULL');
  });

  // Add fields to purchases table
  await addColumnIfMissing('purchases', 'sync_status', (table) => {
    if (knex.client.config.client === 'pg') {
      table.specificType('sync_status', 'sync_status_enum').notNullable().defaultTo('SYNCED');
    } else {
      table.string('sync_status', 20).notNullable().defaultTo('SYNCED');
    }
  });

  await addColumnIfMissing('purchases', 'audit_version', (table) => {
    table.integer('audit_version').notNullable().defaultTo(1);
  });

  await addColumnIfMissing('purchases', 'workflow_instance_id', (table) => {
    table.integer('workflow_instance_id').nullable().references('id').inTable('workflow_instances').onDelete('SET NULL');
  });

  // Add fields to stock_entries table
  await addColumnIfMissing('stock_entries', 'sync_status', (table) => {
    if (knex.client.config.client === 'pg') {
      table.specificType('sync_status', 'sync_status_enum').notNullable().defaultTo('SYNCED');
    } else {
      table.string('sync_status', 20).notNullable().defaultTo('SYNCED');
    }
  });

  await addColumnIfMissing('stock_entries', 'audit_version', (table) => {
    table.integer('audit_version').notNullable().defaultTo(1);
  });

  await addColumnIfMissing('stock_entries', 'workflow_instance_id', (table) => {
    table.integer('workflow_instance_id').nullable().references('id').inTable('workflow_instances').onDelete('SET NULL');
  });

  // Add fields to stock_movements table (if exists)
  const hasStockMovements = await knex.schema.hasTable('stock_movements');
  if (hasStockMovements) {
    await addColumnIfMissing('stock_movements', 'sync_status', (table) => {
      if (knex.client.config.client === 'pg') {
        table.specificType('sync_status', 'sync_status_enum').notNullable().defaultTo('SYNCED');
      } else {
        table.string('sync_status', 20).notNullable().defaultTo('SYNCED');
      }
    });

    await addColumnIfMissing('stock_movements', 'audit_version', (table) => {
      table.integer('audit_version').notNullable().defaultTo(1);
    });

    await addColumnIfMissing('stock_movements', 'workflow_instance_id', (table) => {
      table.integer('workflow_instance_id').nullable().references('id').inTable('workflow_instances').onDelete('SET NULL');
    });
  }
};

exports.down = async function down(knex) {
  // Rollback: Remove added columns
  const tables = ['products', 'purchases', 'stock_entries'];
  const hasStockMovements = await knex.schema.hasTable('stock_movements');
  if (hasStockMovements) tables.push('stock_movements');

  for (const tableName of tables) {
    await knex.schema.alterTable(tableName, (table) => {
      table.dropColumnIfExists('sync_status');
      table.dropColumnIfExists('audit_version');
      table.dropColumnIfExists('workflow_instance_id');
    });
  }

  // Drop ENUM type if using PostgreSQL
  if (knex.client.config.client === 'pg') {
    await knex.raw('DROP TYPE IF EXISTS sync_status_enum CASCADE');
  }
};
