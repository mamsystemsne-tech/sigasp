exports.up = async function (knex) {
  // Vérifier si on utilise PostgreSQL (RLS n'est supporté que par PostgreSQL)
  const isPostgres = knex.client.config.client === 'pg' || knex.client.config.client === 'postgresql';

  if (!isPostgres) {
    // Pour SQLite et autres bases de données, on saute la configuration RLS
    return;
  }

  // Activer RLS sur toutes les tables sensibles
  const tables = [
    'users',
    'products',
    'suppliers',
    'purchases',
    'purchase_items',
    'payments',
    'stock_entries',
    'organizations',
    'subscriptions',
    'projects',
    'warehouses',
    'warehouse_transfers',
    'warehouse_transfer_items',
    'internal_transfers',
    'stock_disposal_requests',
    'stock_disposal_items',
    'stock_disposals',
    'budgets',
    'alerts',
    'documents',
    'audit_logs',
    'sync_logs',
    'api_keys',
    'webhooks',
    'integrations',
    'purchase_requests',
    'quotes',
    'quote_items'
  ];

  // Activer RLS sur chaque table
  for (const table of tables) {
    await knex.raw(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY`);
  }

  // Créer des politiques RLS pour l'isolation par tenant
  // Pour les utilisateurs : peuvent voir/modifier leurs propres données et celles de leur organisation
  await knex.raw(`
    CREATE POLICY users_tenant_isolation ON users
    FOR ALL USING (
      tenant_id::text = current_setting('app.tenant_id', true) OR
      organization_id::text = current_setting('app.organization_id', true)
    )
  `);

  // Pour les organisations : les utilisateurs ne peuvent voir que leur propre organisation
  await knex.raw(`
    CREATE POLICY organizations_tenant_isolation ON organizations
    FOR ALL USING (
      tenant_id::text = current_setting('app.tenant_id', true) OR
      id::text = current_setting('app.organization_id', true)
    )
  `);

  // Pour les autres tables : isolation par tenant_id
  const tenantTables = [
    'products', 'suppliers', 'purchases', 'purchase_items', 'payments',
    'stock_entries', 'subscriptions', 'projects', 'warehouses',
    'warehouse_transfers', 'warehouse_transfer_items', 'internal_transfers',
    'stock_disposal_requests', 'stock_disposal_items', 'stock_disposals',
    'budgets', 'alerts', 'documents', 'sync_logs', 'api_keys',
    'webhooks', 'integrations', 'purchase_requests', 'quotes', 'quote_items'
  ];

  for (const table of tenantTables) {
    await knex.raw(`
      CREATE POLICY ${table}_tenant_isolation ON ${table}
      FOR ALL USING (
        tenant_id::text = current_setting('app.tenant_id', true) OR
        organization_id::text = current_setting('app.organization_id', true)
      )
    `);
  }

  // Pour audit_logs : permettre l'accès en lecture seule aux admins
  await knex.raw(`
    CREATE POLICY audit_logs_tenant_isolation ON audit_logs
    FOR SELECT USING (
      tenant_id::text = current_setting('app.tenant_id', true) OR
      organization_id::text = current_setting('app.organization_id', true)
    )
  `);

  // Créer un rôle applicatif sans BYPASSRLS afin que PostgreSQL reste une barriere d'isolation.
  await knex.raw(`
    CREATE ROLE sigasp_app WITH LOGIN PASSWORD '${process.env.DB_PASSWORD || 'change_me'}';
    GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO sigasp_app;
  `);

  // Créer un rôle pour les utilisateurs normaux
  await knex.raw(`
    CREATE ROLE sigasp_user;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO sigasp_user;
  `);

  // Fonction helper pour définir le contexte tenant
  await knex.raw(`
    CREATE OR REPLACE FUNCTION set_tenant_context(tenant_uuid UUID, org_id INTEGER DEFAULT NULL)
    RETURNS VOID AS $$
    BEGIN
      PERFORM set_config('app.tenant_id', tenant_uuid::text, false);
      IF org_id IS NOT NULL THEN
        PERFORM set_config('app.organization_id', org_id::text, false);
      END IF;
    END;
    $$ LANGUAGE plpgsql SECURITY DEFINER;
  `);

  // Fonction helper pour nettoyer le contexte
  await knex.raw(`
    CREATE OR REPLACE FUNCTION clear_tenant_context()
    RETURNS VOID AS $$
    BEGIN
      PERFORM set_config('app.tenant_id', '', false);
      PERFORM set_config('app.organization_id', '', false);
    END;
    $$ LANGUAGE plpgsql SECURITY DEFINER;
  `);
};

exports.down = async function (knex) {
  // Vérifier si on utilise PostgreSQL (RLS n'est supporté que par PostgreSQL)
  const isPostgres = knex.client.config.client === 'pg' || knex.client.config.client === 'postgresql';

  if (!isPostgres) {
    // Pour SQLite et autres bases de données, on saute la suppression RLS
    return;
  }

  // Supprimer les politiques RLS
  const tables = [
    'users', 'products', 'suppliers', 'purchases', 'purchase_items', 'payments',
    'stock_entries', 'organizations', 'subscriptions', 'projects', 'warehouses',
    'warehouse_transfers', 'warehouse_transfer_items', 'internal_transfers',
    'stock_disposal_requests', 'stock_disposal_items', 'stock_disposals',
    'budgets', 'alerts', 'documents', 'audit_logs', 'sync_logs', 'api_keys',
    'webhooks', 'integrations', 'purchase_requests', 'quotes', 'quote_items'
  ];

  for (const table of tables) {
    await knex.raw(`DROP POLICY IF EXISTS ${table}_tenant_isolation ON ${table}`);
    await knex.raw(`ALTER TABLE ${table} DISABLE ROW LEVEL SECURITY`);
  }

  // Supprimer les rôles
  await knex.raw(`DROP ROLE IF EXISTS sigasp_user`);
  await knex.raw(`DROP ROLE IF EXISTS sigasp_app`);

  // Supprimer les fonctions helper
  await knex.raw(`DROP FUNCTION IF EXISTS set_tenant_context(UUID, INTEGER)`);
  await knex.raw(`DROP FUNCTION IF EXISTS clear_tenant_context()`);
};
