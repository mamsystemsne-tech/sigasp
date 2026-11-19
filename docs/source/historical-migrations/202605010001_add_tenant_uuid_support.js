/**
 * Migration - 202605010001_add_tenant_uuid_support.js
 * Ajoute une colonne tenant_id UUID aux tables concernées pour préparer l'isolation tenant
 * et permettre la future mise en place de politiques RLS PostgreSQL.
 */
const crypto = require("crypto");

const tenantAwareTables = [
  "alerts",
  "api_keys",
  "audit_logs",
  "budgets",
  "documents",
  "integrations",
  "internal_transfers",
  "internal_transfer_items",
  "payments",
  "performance_metrics",
  "products",
  "purchase_items",
  "purchases",
  "purchase_request_approvals",
  "purchase_request_items",
  "purchase_requests",
  "quotes",
  "quote_items",
  "reports",
  "search_indices",
  "stock_by_location",
  "stock_disposals",
  "stock_disposal_items",
  "stock_entries",
  "stock_movements",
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

function uuidColumn(table, knex) {
  if (knex.client.config.client === "pg") {
    return table.uuid("tenant_id").nullable();
  }

  return table.string("tenant_id", 36).nullable();
}

async function addTenantColumnIfMissing(knex, tableName) {
  const tableExists = await knex.schema.hasTable(tableName);
  if (!tableExists) {
    return false;
  }

  const hasTenantColumn = await knex.schema.hasColumn(tableName, "tenant_id");
  if (hasTenantColumn) {
    return true;
  }

  await knex.schema.alterTable(tableName, (table) => {
    uuidColumn(table, knex).index();
  });

  return true;
}

async function ensureOrganizationsTenantIds(knex) {
  const hasOrganizations = await knex.schema.hasTable("organizations");
  if (!hasOrganizations) {
    return;
  }

  const hasTenantColumn = await knex.schema.hasColumn("organizations", "tenant_id");
  if (!hasTenantColumn) {
    await knex.schema.alterTable("organizations", (table) => {
      uuidColumn(table, knex);
    });
  }

  if (knex.client.config.client === "pg") {
    await knex.raw(`UPDATE organizations SET tenant_id = gen_random_uuid() WHERE tenant_id IS NULL`);
  } else {
    const organizations = await knex("organizations").whereNull("tenant_id").select("id");
    for (const organization of organizations) {
      await knex("organizations")
        .where("id", organization.id)
        .update({ tenant_id: crypto.randomUUID() });
    }
  }

  if (knex.client.config.client === "pg") {
    await knex.schema.alterTable("organizations", (table) => {
      table.uuid("tenant_id").notNullable().alter();
    });
  }

  await knex.raw(`CREATE UNIQUE INDEX IF NOT EXISTS organizations_tenant_id_unique_idx ON organizations (tenant_id)`);
}

async function populateTableTenantIds(knex, tableName) {
  const tableExists = await knex.schema.hasTable(tableName);
  if (!tableExists) {
    return;
  }

  const hasOrgColumn = await knex.schema.hasColumn(tableName, "organization_id");
  if (!hasOrgColumn) {
    return;
  }

  const hasTenantColumn = await knex.schema.hasColumn(tableName, "tenant_id");
  if (!hasTenantColumn) {
    return;
  }

  if (knex.client.config.client === "pg") {
    await knex.raw(`
      UPDATE "${tableName}" AS t
      SET tenant_id = o.tenant_id
      FROM organizations o
      WHERE t.organization_id = o.id
        AND t.tenant_id IS NULL
    `);

    await knex.schema.alterTable(tableName, (table) => {
      table.uuid("tenant_id").notNullable().alter();
    });

    await knex.raw(`
      ALTER TABLE "${tableName}"
      ADD CONSTRAINT "${tableName}_tenant_id_fkey"
      FOREIGN KEY (tenant_id)
      REFERENCES organizations (tenant_id)
      ON DELETE CASCADE
    `);
  } else {
    await knex.raw(`
      UPDATE "${tableName}"
      SET tenant_id = (
        SELECT tenant_id
        FROM organizations
        WHERE organizations.id = "${tableName}".organization_id
      )
      WHERE tenant_id IS NULL
    `);
  }
}

exports.up = async function (knex) {
  if (knex.client.config.client === "pg") {
    await knex.raw(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);
  }

  await ensureOrganizationsTenantIds(knex);

  for (const tableName of tenantAwareTables) {
    const added = await addTenantColumnIfMissing(knex, tableName);
    if (!added) {
      continue;
    }

    await populateTableTenantIds(knex, tableName);
  }
};

exports.down = async function (knex) {
  const hasOrganizations = await knex.schema.hasTable("organizations");
  if (hasOrganizations && (await knex.schema.hasColumn("organizations", "tenant_id"))) {
    await knex.schema.alterTable("organizations", (table) => {
      table.dropIndex("tenant_id");
      table.dropColumn("tenant_id");
    });
  }

  for (const tableName of tenantAwareTables) {
    const tableExists = await knex.schema.hasTable(tableName);
    if (!tableExists) {
      continue;
    }

    const hasTenantColumn = await knex.schema.hasColumn(tableName, "tenant_id");
    if (!hasTenantColumn) {
      continue;
    }

    await knex.schema.alterTable(tableName, (table) => {
      table.dropIndex("tenant_id");
      table.dropColumn("tenant_id");
    });
  }
};
