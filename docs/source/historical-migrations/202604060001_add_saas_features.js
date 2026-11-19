/**
 * Migration - 202604060001_add_saas_features.js
 * Ajoute les fonctionnalités SaaS : abonnements, alertes, documents
 */

exports.up = async function(knex) {
  // Fonction utilitaire pour créer une table si elle n'existe pas
  async function createTableIfMissing(tableName, callback) {
    const exists = await knex.schema.hasTable(tableName);
    if (!exists) {
      await knex.schema.createTable(tableName, callback);
    }
  }

  // ============= SUBSCRIPTIONS (FACTURATION SAAS) =============

  await createTableIfMissing('subscriptions', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.enum('plan', ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE']).defaultTo('BASIC');
    table.date('start_date').notNullable();
    table.date('end_date').nullable();
    table.enum('status', ['ACTIVE', 'TRIAL', 'SUSPENDED', 'CANCELLED', 'EXPIRED']).defaultTo('ACTIVE');
    table.enum('payment_method', ['CARD', 'BANK_TRANSFER', 'PAYPAL', 'OTHER']).nullable();
    table.decimal('monthly_price', 10, 2).nullable();
    table.jsonb('features').defaultTo('{}'); // Fonctionnalités activées
    table.timestamps(true, true);

    table.index(['organization_id', 'status']);
    table.index('end_date');
  });

  // ============= ALERTS (ALERTES INTELLIGENTES) =============

  await createTableIfMissing('alerts', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.string('type', 100).notNullable();
    table.string('title', 255).notNullable();
    table.text('message').notNullable();
    table.enum('priority', ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).defaultTo('MEDIUM');
    table.string('status', 50).defaultTo('ACTIVE');
    table.integer('related_entity_id').nullable(); // ID de l'entité concernée
    table.string('related_entity_type').nullable(); // Type d'entité (product, purchase, etc.)
    table.jsonb('metadata').defaultTo('{}'); // Données supplémentaires
    table.timestamp('acknowledged_at').nullable();
    table.integer('acknowledged_by').nullable();
    table.foreign('acknowledged_by').references('id').inTable('users').onDelete('SET NULL');
    table.timestamps(true, true);

    table.index(['organization_id', 'status']);
    table.index(['organization_id', 'type']);
    table.index(['organization_id', 'priority']);
    table.index('created_at');
  });

  // ============= DOCUMENTS (GESTION DOCUMENTAIRE) =============

  await createTableIfMissing('documents', (table) => {
    table.increments('id').primary();
    table.integer('organization_id').unsigned().notNullable();
    table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
    table.string('name', 255).notNullable();
    table.string('original_name', 255).notNullable();
    table.string('mime_type', 100).notNullable();
    table.bigInteger('size_bytes').notNullable();
    table.string('file_path').notNullable(); // Chemin relatif dans le stockage
    table.string('file_url').nullable(); // URL publique si applicable
    table.enum('type', [
      'INVOICE', 'RECEIPT', 'CONTRACT', 'CERTIFICATE', 'REPORT', 'IMAGE', 'OTHER'
    ]).defaultTo('OTHER');
    table.string('linked_module', 50).nullable(); // purchases, payments, suppliers, etc.
    table.integer('linked_entity_id').nullable(); // ID de l'entité liée
    table.text('description').nullable();
    table.enum('status', ['UPLOADED', 'PROCESSING', 'PROCESSED', 'ERROR']).defaultTo('UPLOADED');
    table.jsonb('metadata').defaultTo('{}'); // OCR results, extracted data, etc.
    table.integer('uploaded_by').notNullable();
    table.foreign('uploaded_by').references('id').inTable('users').onDelete('RESTRICT');
    table.timestamps(true, true);

    table.index(['organization_id', 'type']);
    table.index(['organization_id', 'linked_module', 'linked_entity_id']);
    table.index(['organization_id', 'status']);
    table.index('uploaded_by');
  });

  // ============= EXTENSIONS TABLES EXISTANTES =============

  // Ajouter des champs aux suppliers pour la gestion avancée
  await knex.schema.alterTable('suppliers', (table) => {
    table.decimal('rating', 3, 2).nullable(); // Note sur 5
    table.enum('rating_status', ['EXCELLENT', 'GOOD', 'AVERAGE', 'POOR']).nullable();
    table.boolean('is_blacklisted').defaultTo(false);
    table.text('blacklist_reason').nullable();
    table.timestamp('last_rating_update').nullable();
  });

  // Ajouter des champs aux products pour la gestion avancée
  await knex.schema.alterTable('products', (table) => {
    table.string('category', 100).nullable();
    table.integer('stock_min').nullable();
    table.integer('stock_max').nullable();
    table.date('expiry_date').nullable();
    table.boolean('requires_approval').defaultTo(false);
  });

  // Ajouter des champs aux purchases pour les demandes d'achat
  await knex.schema.alterTable('purchases', (table) => {
    table.integer('project_id').nullable();
    table.foreign('project_id').references('id').inTable('projects').onDelete('SET NULL');
    table.integer('requester_id').nullable();
    table.foreign('requester_id').references('id').inTable('users').onDelete('SET NULL');
    table.enum('priority', ['LOW', 'NORMAL', 'HIGH', 'URGENT']).defaultTo('NORMAL');
    table.date('required_date').nullable();
  });

  // Ajouter des champs aux payments pour les demandes de paiement
  await knex.schema.alterTable('payments', (table) => {
    table.enum('payment_type', ['ADVANCE', 'FINAL', 'INSTALLMENT']).defaultTo('FINAL');
    table.integer('installment_number').nullable();
    table.integer('total_installments').nullable();
    table.date('due_date').nullable();
    table.text('payment_terms').nullable();
  });

  // ============= AJOUT INDEX POUR PERF =============

  await knex.schema.table('suppliers', (table) => {
    table.index(['organization_id', 'is_blacklisted']);
    table.index(['organization_id', 'rating']);
  });

  await knex.schema.table('products', (table) => {
    table.index(['organization_id', 'category']);
    table.index(['organization_id', 'requires_approval']);
    table.index(['organization_id', 'expiry_date']);
  });

  await knex.schema.table('purchases', (table) => {
    table.index(['organization_id', 'project_id']);
    table.index(['organization_id', 'requester_id']);
    table.index(['organization_id', 'priority']);
  });

  await knex.schema.table('payments', (table) => {
    table.index(['organization_id', 'payment_type']);
    table.index(['organization_id', 'due_date']);
  });
};

exports.down = async function(knex) {
  // Supprimer les nouvelles tables
  await knex.schema.dropTableIfExists('documents');
  await knex.schema.dropTableIfExists('alerts');
  await knex.schema.dropTableIfExists('subscriptions');

  // Revertir les modifications des tables existantes
  await knex.schema.alterTable('suppliers', (table) => {
    table.dropColumn('rating');
    table.dropColumn('rating_status');
    table.dropColumn('is_blacklisted');
    table.dropColumn('blacklist_reason');
    table.dropColumn('last_rating_update');
  });

  await knex.schema.alterTable('products', (table) => {
    table.dropColumn('category');
    table.dropColumn('stock_min');
    table.dropColumn('stock_max');
    table.dropColumn('expiry_date');
    table.dropColumn('requires_approval');
  });

  await knex.schema.alterTable('purchases', (table) => {
    table.dropColumn('project_id');
    table.dropColumn('requester_id');
    table.dropColumn('priority');
    table.dropColumn('required_date');
  });

  await knex.schema.alterTable('payments', (table) => {
    table.dropColumn('payment_type');
    table.dropColumn('installment_number');
    table.dropColumn('total_installments');
    table.dropColumn('due_date');
    table.dropColumn('payment_terms');
  });
};