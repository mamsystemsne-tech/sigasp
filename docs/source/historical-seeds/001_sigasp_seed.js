const bcrypt = require("bcryptjs");
const crypto = require("crypto");

/**
 * @param {import('knex').Knex} knex
 */
exports.seed = async function seed(knex) {
  const client = knex.client.config.client;
  const filename = knex.client.config.connection?.filename;
  const isInMemorySqlite = ['sqlite3', 'better-sqlite3'].includes(client) && filename === ':memory:';
  const explicitlyAllowedDevelopmentSeed = process.env.NODE_ENV === 'development' &&
    process.env.SIGASP_ALLOW_DESTRUCTIVE_DEMO_SEED === 'true';

  if (!isInMemorySqlite && !explicitlyAllowedDevelopmentSeed) {
    throw new Error('Demo seed refused. It is allowed only for an in-memory SQLite test DB or with NODE_ENV=development and SIGASP_ALLOW_DESTRUCTIVE_DEMO_SEED=true.');
  }

  const candidateTables = [
    "payments",
    "purchase_items",
    "purchase_order_items",
    "purchases",
    "purchase_orders",
    "stock_entries",
    "sync_logs",
    "stock_movements",
    "approvisionnements",
    "sorties_stock",
    "products",
    "suppliers",
    "users"
  ];

  const existingTables = [];

  for (const tableName of candidateTables) {
    const exists = await knex.schema.hasTable(tableName);

    if (exists) {
      existingTables.push(tableName);
    }
  }

  if (existingTables.length) {
    if (knex.client.config.client === 'sqlite3' || knex.client.config.client === 'better-sqlite3') {
      // SQLite doesn't support TRUNCATE, use DELETE FROM
      for (const tableName of existingTables) {
        await knex(tableName).del();
      }
      // Reset autoincrement sequences for SQLite
      for (const tableName of existingTables) {
        await knex.raw(`DELETE FROM sqlite_sequence WHERE name='${tableName}'`);
      }
    } else {
      await knex.raw(`TRUNCATE TABLE ${existingTables.map((tableName) => `"${tableName}"`).join(", ")} RESTART IDENTITY CASCADE`);
    }
  }

  // ============= ORGANIZATION =============
  const tenantId = crypto.randomUUID ? crypto.randomUUID() : require('uuid').v4();

  const [organization] = await knex("organizations")
    .insert({
      name: "SIGASP Demo Organization",
      country: "Senegal",
      plan: "BASIC",
      subscription_status: "ACTIVE",
      tenant_id: tenantId
    })
    .returning(["id"]);

  const passwordHash = await bcrypt.hash("Admin123!", 12);

  const [admin] = await knex("users")
    .insert({
      full_name: "Administrateur SIGASP",
      email: "admin@sigasp.local",
      password_hash: passwordHash,
      role: "SUPER_ADMIN",
      organization_id: organization.id,
      tenant_id: tenantId
    })
    .returning(["id", "email"]);

  await knex("users").insert([
    {
      full_name: "Administrateur Organisation",
      email: "org-admin@sigasp.local",
      password_hash: passwordHash,
      role: "ORG_ADMIN",
      organization_id: organization.id,
      tenant_id: tenantId
    },
    {
      full_name: "Responsable Achats",
      email: "procurement@sigasp.local",
      password_hash: passwordHash,
      role: "PROCUREMENT",
      organization_id: organization.id,
      tenant_id: tenantId
    },
    {
      full_name: "Responsable Finance",
      email: "finance@sigasp.local",
      password_hash: passwordHash,
      role: "FINANCE",
      organization_id: organization.id,
      tenant_id: tenantId
    },
    {
      full_name: "Responsable Entrepot",
      email: "warehouse@sigasp.local",
      password_hash: passwordHash,
      role: "WAREHOUSE",
      organization_id: organization.id,
      tenant_id: tenantId
    },
    {
      full_name: "Auditeur",
      email: "auditor@sigasp.local",
      password_hash: passwordHash,
      role: "AUDITOR",
      organization_id: organization.id,
      tenant_id: tenantId
    }
  ]);

  const [supplier] = await knex("suppliers")
    .insert({
      code: "SUP-001",
      name: "Fournitures Generales",
      email: "contact@fournitures.local",
      phone: "+2340000000",
      address: "Zone logistique",
      organization_id: organization.id,
      tenant_id: tenantId
    })
    .returning(["id"]);

  const products = await knex("products")
    .insert([
      {
        sku: "PRD-IT-001",
        name: "Ordinateur portable",
        description: "Poste bureautique standard",
        unit: "piece",
        unit_price: 285000,
        reorder_level: 5,
        product_code: "IT-001",
        category_code: "IT",
        product_type_code: "ELECTRONICS",
        unit_of_measure: "piece",
        who_family: "IT EQUIPMENT",
        clic: "CLIC-001",
        quality_category: "STANDARD",
        metadata: JSON.stringify({ source: "seed", category: "hardware" }),
        batch_tracking: false,
        expiry_tracking: false,
        cold_chain_required: false,
        narcotic_controlled: false,
        min_stock_level: 2,
        max_stock_level: 20,
        organization_id: organization.id,
        tenant_id: tenantId
      },
      {
        sku: "PRD-IT-002",
        name: "Imprimante reseau",
        description: "Imprimante de service achat",
        unit: "piece",
        unit_price: 165000,
        reorder_level: 3,
        product_code: "IT-002",
        category_code: "IT",
        product_type_code: "ELECTRONICS",
        unit_of_measure: "piece",
        who_family: "IT EQUIPMENT",
        clic: "CLIC-002",
        quality_category: "STANDARD",
        metadata: JSON.stringify({ source: "seed", category: "hardware" }),
        batch_tracking: false,
        expiry_tracking: false,
        cold_chain_required: false,
        narcotic_controlled: false,
        min_stock_level: 1,
        max_stock_level: 10,
        organization_id: organization.id,
        tenant_id: tenantId
      }
    ])
    .returning(["id", "unit_price"]);

  await knex("stock_entries").insert([
    {
      product_id: products[0].id,
      operation: "IN",
      quantity: 12,
      reference_code: "SEED-001",
      reason: "Stock initial",
      created_by: admin.id,
      organization_id: organization.id,
      tenant_id: tenantId,
      metadata: JSON.stringify({ source: "seed" })
    },
    {
      product_id: products[1].id,
      operation: "IN",
      quantity: 4,
      reference_code: "SEED-002",
      reason: "Stock initial",
      created_by: admin.id,
      organization_id: organization.id,
      tenant_id: tenantId,
      metadata: JSON.stringify({ source: "seed" })
    }
  ]);

  const [purchase] = await knex("purchases")
    .insert({
      reference: "PUR-2026-0001",
      supplier_id: supplier.id,
      status: "PENDING",
      expected_date: "2026-04-30",
      total_amount: 450000,
      created_by: admin.id,
      organization_id: organization.id,
      tenant_id: tenantId,
      notes: "Commande de lancement"
    })
    .returning(["id"]);

  await knex("purchase_items").insert([
    {
      purchase_id: purchase.id,
      product_id: products[0].id,
      quantity: 1,
      received_quantity: 0,
      unit_price: 285000,
      line_total: 285000,
      organization_id: organization.id,
      tenant_id: tenantId
    },
    {
      purchase_id: purchase.id,
      product_id: products[1].id,
      quantity: 1,
      received_quantity: 0,
      unit_price: 165000,
      line_total: 165000,
      organization_id: organization.id,
      tenant_id: tenantId
    }
  ]);
};
