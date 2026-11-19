/**
 * Migration - 202604050001_add_multi_tenant_support.js
 * Ajoute le support multi-tenant avec isolation par organisation
 */

exports.up = async function(knex) {
  // ============= ORGANIZATIONS =============

  await knex.schema.createTable('organizations', (table) => {
    table.increments('id').primary();
    table.string('name', 255).notNullable();
    table.string('country', 100).nullable();
    table.enum('plan', ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE']).defaultTo('BASIC');
    table.enum('subscription_status', ['ACTIVE', 'TRIAL', 'SUSPENDED', 'CANCELLED']).defaultTo('ACTIVE');
    table.timestamps(true, true);
  });

  // ============= AJOUT ORGANIZATION_ID AUX TABLES EXISTANTES =============

  // Users
  await knex.schema.alterTable('users', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // Suppliers
  await knex.schema.alterTable('suppliers', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // Products
  await knex.schema.alterTable('products', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // Stock entries
  await knex.schema.alterTable('stock_entries', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // Purchases
  await knex.schema.alterTable('purchases', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // Purchase items
  await knex.schema.alterTable('purchase_items', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // Payments
  await knex.schema.alterTable('payments', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // Sync logs
  await knex.schema.alterTable('sync_logs', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // Warehouses
  await knex.schema.alterTable('warehouses', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // Warehouse locations
  await knex.schema.alterTable('warehouse_locations', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // Stock by location
  await knex.schema.alterTable('stock_by_location', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // Internal transfers
  await knex.schema.alterTable('internal_transfers', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // Internal transfer items
  await knex.schema.alterTable('internal_transfer_items', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // Warehouse transfers
  await knex.schema.alterTable('warehouse_transfers', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // Warehouse transfer items
  await knex.schema.alterTable('warehouse_transfer_items', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // Stock disposal requests
  await knex.schema.alterTable('stock_disposal_requests', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // Stock disposal items
  await knex.schema.alterTable('stock_disposal_items', (table) => {
    table.integer('organization_id').unsigned().nullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.index('organization_id');
  });

  // ============= NOUVELLES TABLES =============

  // Projects (pour lier aux purchase requests)
  const projectsExists = await knex.schema.hasTable('projects');
  if (!projectsExists) {
    await knex.schema.createTable('projects', (table) => {
      table.increments('id').primary();
      table.integer('organization_id').unsigned().notNullable();
      table.string('name', 255).notNullable();
      table.text('description').nullable();
      table.enum('status', ['ACTIVE', 'COMPLETED', 'CANCELLED']).defaultTo('ACTIVE');
      table.timestamps(true, true);

      table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
      table.index('organization_id');
      table.index('status');
    });
  }

  // Stock Movements (remplace/amplifie stock_entries)
  const stockMovementsExists = await knex.schema.hasTable('stock_movements');
  if (!stockMovementsExists) {
    await knex.schema.createTable('stock_movements', (table) => {
      table.increments('id').primary();
      table.integer('organization_id').unsigned().notNullable();
      table.integer('product_id').unsigned().notNullable();
      table.integer('warehouse_id').unsigned().nullable();
      table.integer('location_id').unsigned().nullable();
      table.enum('movement_type', ['IN_PURCHASE', 'OUT_SALE', 'TRANSFER_IN', 'TRANSFER_OUT', 'ADJUSTMENT', 'DISPOSAL']).notNullable();
      table.integer('quantity').notNullable();
      table.integer('balance_before').notNullable();
      table.integer('balance_after').notNullable();
      table.string('reference', 100).nullable();
      table.text('notes').nullable();
      table.integer('created_by').unsigned().nullable();
      table.timestamps(true, true);

      table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
      table.foreign('product_id').references('id').inTable('products').onDelete('RESTRICT');
      table.foreign('warehouse_id').references('id').inTable('warehouses').onDelete('SET NULL');
      table.foreign('location_id').references('id').inTable('warehouse_locations').onDelete('SET NULL');
      table.foreign('created_by').references('id').inTable('users').onDelete('SET NULL');
      table.index('organization_id');
      table.index('product_id');
      table.index('warehouse_id');
      table.index('movement_type');
      table.index('created_at');
    });
  }

  // Documents
  const documentsExists = await knex.schema.hasTable('documents');
  if (!documentsExists) {
    await knex.schema.createTable('documents', (table) => {
      table.increments('id').primary();
      table.integer('organization_id').unsigned().notNullable();
      table.enum('type', ['INVOICE', 'RECEIPT', 'CONTRACT', 'REPORT', 'OTHER']).notNullable();
      table.string('linked_module', 50).nullable(); // purchases, payments, etc.
      table.integer('linked_id').unsigned().nullable();
      table.string('file_name', 255).notNullable();
      table.string('file_url', 500).notNullable();
      table.string('mime_type', 100).nullable();
      table.integer('file_size').unsigned().nullable();
      table.integer('uploaded_by').unsigned().nullable();
      table.timestamps(true, true);

      table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
      table.foreign('uploaded_by').references('id').inTable('users').onDelete('SET NULL');
      table.index('organization_id');
      table.index('linked_module');
      table.index('linked_id');
    });
  }

  // Alerts
  const alertsExists = await knex.schema.hasTable('alerts');
  if (!alertsExists) {
    await knex.schema.createTable('alerts', (table) => {
      table.increments('id').primary();
      table.integer('organization_id').unsigned().notNullable();
      table.string('type', 100).notNullable();
      table.string('message', 500).notNullable();
      table.enum('priority', ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).defaultTo('MEDIUM');
      table.string('status', 50).defaultTo('ACTIVE');
      table.jsonb('metadata').nullable();
      table.integer('user_id').unsigned().nullable(); // destinataire spécifique
      table.timestamps(true, true);

      table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
      table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
      table.index('organization_id');
      table.index('user_id');
      table.index('status');
      table.index('type');
    });
  }

  // ============= MISE À JOUR DES CONTRAINTES EXISTANTES =============

  // Ajouter organization_id aux contraintes de clés étrangères existantes
  // Note: Les FK existantes restent mais sont maintenant filtrées par organization_id

  // Par exemple, supplier_id dans purchases doit maintenant être du même organization
  // Cela sera géré au niveau application avec des filtres

  // ============= DONNÉES DE DÉMARRAGE =============

  // Créer une organisation par défaut pour les données existantes
  await knex('organizations').insert({
    name: 'Default Organization',
    country: 'SN',
    plan: 'BASIC',
    subscription_status: 'ACTIVE',
    created_at: knex.fn.now(),
    updated_at: knex.fn.now()
  });

  // Assigner l'organisation par défaut à toutes les données existantes
  const defaultOrg = await knex('organizations').where('name', 'Default Organization').first();

  if (defaultOrg) {
    await knex('users').update({ organization_id: defaultOrg.id });
    await knex('suppliers').update({ organization_id: defaultOrg.id });
    await knex('products').update({ organization_id: defaultOrg.id });
    await knex('stock_entries').update({ organization_id: defaultOrg.id });
    await knex('purchases').update({ organization_id: defaultOrg.id });
    await knex('purchase_items').update({ organization_id: defaultOrg.id });
    await knex('payments').update({ organization_id: defaultOrg.id });
    await knex('sync_logs').update({ organization_id: defaultOrg.id });
    await knex('warehouses').update({ organization_id: defaultOrg.id });
    await knex('warehouse_locations').update({ organization_id: defaultOrg.id });
    await knex('stock_by_location').update({ organization_id: defaultOrg.id });
    await knex('internal_transfers').update({ organization_id: defaultOrg.id });
    await knex('internal_transfer_items').update({ organization_id: defaultOrg.id });
    await knex('warehouse_transfers').update({ organization_id: defaultOrg.id });
    await knex('warehouse_transfer_items').update({ organization_id: defaultOrg.id });
    await knex('stock_disposal_requests').update({ organization_id: defaultOrg.id });
    await knex('stock_disposal_items').update({ organization_id: defaultOrg.id });
  }

  // Rendre organization_id NOT NULL après migration des données
  const tablesToMakeNotNull = [
    'users', 'suppliers', 'products', 'stock_entries', 'purchases',
    'purchase_items', 'payments', 'sync_logs', 'warehouses',
    'warehouse_locations', 'stock_by_location', 'internal_transfers',
    'internal_transfer_items', 'warehouse_transfers', 'warehouse_transfer_items',
    'stock_disposal_requests', 'stock_disposal_items'
  ];

  for (const tableName of tablesToMakeNotNull) {
    await knex.raw(`ALTER TABLE "${tableName}" ALTER COLUMN "organization_id" SET NOT NULL`);
  }
};

exports.down = async function(knex) {
  // Supprimer les nouvelles tables
  await knex.schema.dropTableIfExists('alerts');
  await knex.schema.dropTableIfExists('documents');
  await knex.schema.dropTableIfExists('stock_movements');
  await knex.schema.dropTableIfExists('projects');

  // Supprimer organization_id des tables existantes
  const tablesToAlter = [
    'users', 'suppliers', 'products', 'stock_entries', 'purchases',
    'purchase_items', 'payments', 'sync_logs', 'warehouses',
    'warehouse_locations', 'stock_by_location', 'internal_transfers',
    'internal_transfer_items', 'warehouse_transfers', 'warehouse_transfer_items',
    'stock_disposal_requests', 'stock_disposal_items'
  ];

  for (const tableName of tablesToAlter) {
    await knex.schema.alterTable(tableName, (table) => {
      table.dropForeign(tableName + '_organization_id_foreign');
      table.dropIndex(tableName + '_organization_id_index');
      table.dropColumn('organization_id');
    });
  }

  // Supprimer la table organizations
  await knex.schema.dropTableIfExists('organizations');
};