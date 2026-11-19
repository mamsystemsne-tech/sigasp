const tenantTables = [
  "alerts",
  "api_keys",
  "audit_logs",
  "budgets",
  "documents",
  "integrations",
  "internal_transfers",
  "payments",
  "products",
  "projects",
  "purchase_items",
  "purchases",
  "purchase_request_items",
  "purchase_requests",
  "quotes",
  "quote_items",
  "refresh_tokens",
  "reports",
  "search_indices",
  "stock_disposals",
  "stock_disposal_items",
  "stock_disposal_requests",
  "stock_entries",
  "subscriptions",
  "suppliers",
  "sync_logs",
  "users",
  "warehouse_locations",
  "warehouses",
  "warehouse_transfer_items",
  "warehouse_transfers",
  "webhooks",
  "webhook_logs"
];

async function tableExists(knex, tableName) {
  return knex.schema.hasTable(tableName);
}

exports.up = async function up(knex) {
  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);

  if (!isPostgres) {
    return;
  }

  await knex.raw(`
    CREATE OR REPLACE FUNCTION set_tenant_context(tenant_uuid UUID, org_id INTEGER DEFAULT NULL)
    RETURNS VOID AS $$
    BEGIN
      PERFORM set_config('app.tenant_id', tenant_uuid::text, true);
      IF org_id IS NOT NULL THEN
        PERFORM set_config('app.organization_id', org_id::text, true);
      ELSE
        PERFORM set_config('app.organization_id', '', true);
      END IF;
    END;
    $$ LANGUAGE plpgsql SECURITY DEFINER;
  `);

  await knex.raw(`
    CREATE OR REPLACE FUNCTION clear_tenant_context()
    RETURNS VOID AS $$
    BEGIN
      PERFORM set_config('app.tenant_id', '', true);
      PERFORM set_config('app.organization_id', '', true);
    END;
    $$ LANGUAGE plpgsql SECURITY DEFINER;
  `);

  for (const tableName of tenantTables) {
    if (!(await tableExists(knex, tableName))) {
      continue;
    }

    await knex.raw(`ALTER TABLE ?? ENABLE ROW LEVEL SECURITY`, [tableName]);
    await knex.raw(`ALTER TABLE ?? FORCE ROW LEVEL SECURITY`, [tableName]);
  }

  if (await tableExists(knex, "organizations")) {
    await knex.raw(`ALTER TABLE ?? ENABLE ROW LEVEL SECURITY`, ["organizations"]);
    await knex.raw(`ALTER TABLE ?? FORCE ROW LEVEL SECURITY`, ["organizations"]);
  }

  if (await tableExists(knex, "audit_logs")) {
    await knex.raw(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_policies
          WHERE schemaname = 'public'
            AND tablename = 'audit_logs'
            AND policyname = 'audit_logs_tenant_insert'
        ) THEN
          CREATE POLICY audit_logs_tenant_insert ON audit_logs
          FOR INSERT WITH CHECK (
            tenant_id::text = current_setting('app.tenant_id', true) OR
            organization_id::text = current_setting('app.organization_id', true)
          );
        END IF;
      END $$;
    `);
  }

  await knex.raw(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sigasp_app') THEN
        CREATE ROLE sigasp_app LOGIN PASSWORD 'change_me';
      END IF;

      ALTER ROLE sigasp_app NOBYPASSRLS;
      GRANT USAGE ON SCHEMA public TO sigasp_app;
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO sigasp_app;
      GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO sigasp_app;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO sigasp_app;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO sigasp_app;
    END $$;
  `);
};

exports.down = async function down(knex) {
  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);

  if (!isPostgres) {
    return;
  }

  for (const tableName of tenantTables) {
    if (!(await tableExists(knex, tableName))) {
      continue;
    }

    await knex.raw(`ALTER TABLE ?? NO FORCE ROW LEVEL SECURITY`, [tableName]);
  }

  if (await tableExists(knex, "organizations")) {
    await knex.raw(`ALTER TABLE ?? NO FORCE ROW LEVEL SECURITY`, ["organizations"]);
  }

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
};
