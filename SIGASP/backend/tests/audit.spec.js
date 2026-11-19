const bcrypt = require("bcryptjs");
const app = require("../src/app");

const resetCandidateTables = [
  "payments",
  "purchase_items",
  "purchase_order_items",
  "purchases",
  "purchase_orders",
  "stock_entries",
  "sync_logs",
  "sync_outbox",
  "stock_movements",
  "approvisionnements",
  "sorties_stock",
  "mouvements_stock",
  "products",
  "produits",
  "suppliers",
  "alerts",
  "documents",
  "audit_logs",
  "refresh_tokens",
  "purchase_requests",
  "quotes",
  "quote_items",
  "subscriptions",
  "api_keys",
  "webhooks",
  "integrations",
  "warehouses",
  "warehouse_transfers",
  "warehouse_transfer_items",
  "internal_transfers",
  "stock_disposal_requests",
  "stock_disposal_items",
  "stock_disposals",
  "projects",
  "organizations",
  "users"
];

async function resetDatabase(db) {
  const existingTables = [];
  for (const tableName of resetCandidateTables) {
    if (await db.schema.hasTable(tableName)) {
      existingTables.push(tableName);
    }
  }

  if (existingTables.length === 0) {
    return;
  }

  if (["sqlite3", "better-sqlite3"].includes(db.client.config.client)) {
    for (const tableName of existingTables) {
      await db(tableName).del();
    }
    for (const tableName of existingTables) {
      await db.raw(`DELETE FROM sqlite_sequence WHERE name='${tableName}'`);
    }
  } else {
    await db.raw(
      `TRUNCATE TABLE ${existingTables.map((tableName) => `"${tableName}"`).join(", ")} RESTART IDENTITY CASCADE`
    );
  }
}

async function seedBaseData(db) {
  const passwordHash = await bcrypt.hash("Admin123!", 12);

  const [organization] = await db("organizations")
    .insert({
      name: "SIGASP Audit Org",
      country: "NE",
      plan: "BASIC",
      subscription_status: "ACTIVE"
    })
    .returning(["id"]);

  const [admin] = await db("users")
    .insert({
      full_name: "Audit Admin",
      email: "audit-admin@sigasp.local",
      password_hash: passwordHash,
      role: "ADMIN",
      organization_id: organization.id
    })
    .returning(["id", "email", "organization_id"]);

  return { organization, admin };
}

async function loginAsAdmin() {
  const response = await app.inject({
    method: "POST",
    url: "/api/auth/login",
    payload: {
      email: "audit-admin@sigasp.local",
      password: "Admin123!"
    }
  });

  expect(response.statusCode).toBe(200);
  return response.json().token;
}

let isPostgres = false;

beforeAll(async () => {
  await app.ready();
  await app.db.migrate.latest();
  isPostgres = ["pg", "postgresql"].includes(app.db.client.config.client);
});

beforeEach(async () => {
  await resetDatabase(app.db);
  await seedBaseData(app.db);
});

afterAll(async () => {
  await app.close();
});

describe("audit logs", () => {
  it("creates an audit log entry for a create action", async () => {
    const token = await loginAsAdmin();
    const payload = {
      sku: "PRD-AUDT-001",
      name: "Audit Test Product",
      description: "Enregistre un log d'audit",
      unit: "piece",
      unit_price: 123.45,
      reorder_level: 1,
      organization_id: 1
    };

    const response = await app.inject({
      method: "POST",
      url: "/api/products",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload
    });

    expect(response.statusCode).toBe(201);
    const createdProduct = response.json();
    expect(createdProduct).toMatchObject({
      sku: payload.sku,
      name: payload.name
    });
    const auditLog = await app.db("audit_logs")
      .where({
        action: "CREATE",
        entity_type: "products",
        entity_id: createdProduct.id
      })
      .first();

    expect(auditLog).toBeDefined();
    expect(typeof auditLog.user_id).toBe("number");
    expect(auditLog.module).toBe("products");
    const newData = typeof auditLog.new_data === "string" ? JSON.parse(auditLog.new_data) : auditLog.new_data;
    expect(newData).toEqual(expect.objectContaining({ sku: payload.sku, name: payload.name }));
    expect(auditLog.old_data).toBeNull();
    expect(auditLog.ip_address).toBeDefined();
    expect(auditLog.user_agent).toBeDefined();
    expect(auditLog.created_at || auditLog.timestamp).toBeDefined();
    if (auditLog.tenant_id !== undefined) {
      expect(auditLog.tenant_id).toBeTruthy();
    }
  });

  test("prevents updates and deletes on audit logs", async () => {
    if (!isPostgres) {
      return;
    }

    const token = await loginAsAdmin();
    const response = await app.inject({
      method: "POST",
      url: "/api/products",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        sku: "PRD-AUDT-002",
        name: "Audit Lock Test Product",
        description: "Teste la protection append-only",
        unit: "piece",
        unit_price: 99.99,
        reorder_level: 2,
        organization_id: 1
      }
    });

    expect(response.statusCode).toBe(201);
    const createdProduct = response.json();

    const auditLog = await app.db("audit_logs")
      .where({ action: "CREATE", entity_type: "products", entity_id: createdProduct.id })
      .first();

    expect(auditLog).toBeDefined();

    await expect(app.db.raw("UPDATE audit_logs SET action = ? WHERE id = ?", ["UPDATE", auditLog.id])).rejects.toThrow();
    await expect(app.db.raw("DELETE FROM audit_logs WHERE id = ?", [auditLog.id])).rejects.toThrow();
  });
});
