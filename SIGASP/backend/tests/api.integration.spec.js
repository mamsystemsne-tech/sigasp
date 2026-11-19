const bcrypt = require("bcryptjs");
const { generateTotp } = require("../src/common/mfa");

// Set test environment before loading app
process.env.NODE_ENV = "test";

// Load app after setting environment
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

  if (existingTables.length) {
    if (db.client.config.client === 'sqlite3' || db.client.config.client === 'better-sqlite3') {
      // SQLite doesn't support TRUNCATE, use DELETE FROM
      for (const tableName of existingTables) {
        await db(tableName).del();
      }
      // Reset autoincrement sequences for SQLite
      for (const tableName of existingTables) {
        await db.raw(`DELETE FROM sqlite_sequence WHERE name='${tableName}'`);
      }
    } else {
      await db.raw(
        `TRUNCATE TABLE ${existingTables.map((tableName) => `"${tableName}"`).join(", ")} RESTART IDENTITY CASCADE`
      );
    }
  }
}

async function seedBaseData(db) {
  const passwordHash = await bcrypt.hash("Admin123!", 12);

  const [organization] = await db("organizations")
    .insert({
      name: "SIGASP Integration Org",
      country: "NE",
      plan: "BASIC",
      subscription_status: "ACTIVE"
    })
    .returning(["id"]);

  const [admin] = await db("users")
    .insert({
      full_name: "Administrateur SIGASP",
      email: "admin@sigasp.local",
      password_hash: passwordHash,
      role: "SUPER_ADMIN",
      organization_id: organization.id
    })
    .returning(["id", "email", "organization_id"]);

  const [supplier] = await db("suppliers")
    .insert({
      code: "SUP-001",
      name: "Fournisseur Integration",
      email: "supplier@example.com",
      phone: "+23400000001",
      address: "Niamey",
      organization_id: organization.id
    })
    .returning(["id"]);

  const [product] = await db("products")
    .insert({
      sku: "PRD-IT-010",
      name: "Routeur entreprise",
      description: "Equipement reseau",
      unit: "piece",
      unit_price: 10000,
      reorder_level: 2,
      organization_id: organization.id
    })
    .returning(["id"]);

  return { organization, admin, supplier, product };
}

async function loginAsAdmin() {
  const response = await app.inject({
    method: "POST",
    url: "/api/auth/login",
    payload: {
      email: "admin@sigasp.local",
      password: "Admin123!"
    }
  });

  expect(response.statusCode).toBe(200);
  return response.json().token;
}

async function createAuditorUser() {
  const passwordHash = await bcrypt.hash("Auditor123!", 12);
  const organization = await app.db("organizations").first("id");

  await app.db("users").insert({
    full_name: "Auditeur SIGASP",
    email: "auditor@sigasp.local",
    password_hash: passwordHash,
    role: "AUDITOR",
    organization_id: organization.id
  });

  return {
    email: "auditor@sigasp.local",
    password: "Auditor123!"
  };
}

describe("api integration", () => {
  beforeAll(async () => {
    await app.ready();
    await app.db.migrate.latest();
  });

  beforeEach(async () => {
    await resetDatabase(app.db);
    await seedBaseData(app.db);
  });

  afterAll(async () => {
    await app.close();
  });

  it("logs in with seeded admin credentials", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: {
        email: "admin@sigasp.local",
        password: "Admin123!"
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      token: expect.any(String),
      user: {
        email: "admin@sigasp.local",
        role: "SUPER_ADMIN",
        organizationId: expect.any(Number)
      }
    });
  });

  it("embeds the tenant context in the login token payload", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: {
        email: "admin@sigasp.local",
        password: "Admin123!"
      }
    });

    expect(response.statusCode).toBe(200);

    const [, payload] = response.json().token.split(".");
    const decodedPayload = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));

    expect(decodedPayload).toMatchObject({
      email: "admin@sigasp.local",
      organizationId: expect.any(Number),
      organization_id: expect.any(Number)
    });
  });

  it("allows AUDITOR read-only access and rejects write operations", async () => {
    const auditor = await createAuditorUser();

    const loginResponse = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: {
        email: auditor.email,
        password: auditor.password
      }
    });

    expect(loginResponse.statusCode).toBe(200);
    const token = loginResponse.json().token;

    const readResponse = await app.inject({
      method: "GET",
      url: "/api/products",
      headers: {
        authorization: `Bearer ${token}`
      }
    });

    expect(readResponse.statusCode).toBe(200);
    expect(Array.isArray(readResponse.json())).toBe(true);

    const writeResponse = await app.inject({
      method: "POST",
      url: "/api/products",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        sku: "PRD-AUD-001",
        name: "Produit interdite",
        unit: "piece",
        unit_price: 1000,
        reorder_level: 1
      }
    });

    expect(writeResponse.statusCode).toBe(403);
    expect(writeResponse.json()).toMatchObject({
      error: expect.any(String)
    });
  });

  it("keeps db.raw composable for query builder fragments", async () => {
    const fragment = app.db.raw("select 1 as ok");

    expect(typeof fragment.toSQL).toBe("function");
  });

  it("returns dashboard metrics without executing raw select fragments separately", async () => {
    const token = await loginAsAdmin();

    const response = await app.inject({
      method: "GET",
      url: "/api/dashboard/metrics",
      headers: {
        authorization: `Bearer ${token}`
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      cards: {
        totalProducts: 1
      },
      charts: {
        stockTrend: expect.any(Array),
        purchasesByMonth: expect.any(Array),
        paymentsTrend: expect.any(Array)
      }
    });
  });

  it("exposes liveness, readiness and Prometheus metrics", async () => {
    const liveResponse = await app.inject({ method: "GET", url: "/live" });
    expect(liveResponse.statusCode).toBe(200);
    expect(liveResponse.json()).toMatchObject({ status: "ok" });

    const readyResponse = await app.inject({ method: "GET", url: "/ready" });
    expect(readyResponse.statusCode).toBe(200);
    expect(readyResponse.json()).toMatchObject({ status: "ready", database: "up" });

    const metricsResponse = await app.inject({ method: "GET", url: "/metrics" });
    expect(metricsResponse.statusCode).toBe(200);
    expect(metricsResponse.body).toContain("sigasp_up 1");
    expect(metricsResponse.body).toContain("http_requests_total");
  });

  it("enforces MFA after setup verification", async () => {
    const token = await loginAsAdmin();

    const setupResponse = await app.inject({
      method: "POST",
      url: "/api/auth/mfa/setup",
      headers: {
        authorization: `Bearer ${token}`
      }
    });

    expect(setupResponse.statusCode).toBe(200);
    expect(setupResponse.json()).toMatchObject({
      secret: expect.any(String),
      otpauthUri: expect.stringContaining("otpauth://totp/")
    });

    const mfaCode = generateTotp(setupResponse.json().secret);
    const verifyResponse = await app.inject({
      method: "POST",
      url: "/api/auth/mfa/verify",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        code: mfaCode
      }
    });

    expect(verifyResponse.statusCode).toBe(200);
    expect(verifyResponse.json()).toMatchObject({ success: true, mfaEnabled: true });

    const rejectedLogin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: {
        email: "admin@sigasp.local",
        password: "Admin123!"
      }
    });

    expect(rejectedLogin.statusCode).toBe(401);
    expect(rejectedLogin.json()).toMatchObject({ code: "MFA_REQUIRED" });

    const acceptedLogin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: {
        email: "admin@sigasp.local",
        password: "Admin123!",
        mfaCode: generateTotp(setupResponse.json().secret)
      }
    });

    expect(acceptedLogin.statusCode).toBe(200);
    expect(acceptedLogin.json()).toMatchObject({
      token: expect.any(String),
      user: {
        email: "admin@sigasp.local",
        mfaEnabled: true
      }
    });
  });

  it("creates a purchase order through the API", async () => {
    const token = await loginAsAdmin();

    const supplier = await app.db("suppliers").first("id");
    const product = await app.db("products").first("id");

    const response = await app.inject({
      method: "POST",
      url: "/api/purchases",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        reference: "PUR-2026-0100",
        supplierId: supplier.id,
        expectedDate: "2026-04-30",
        notes: "Commande integration",
        items: [
          {
            productId: product.id,
            quantity: 2,
            unitPrice: 10000
          }
        ]
      }
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({
      reference: "PUR-2026-0100",
      status: "PENDING",
      totalAmount: expect.any(Number)
    });
  });

  it("creates a valid payment and rejects an overpayment", async () => {
    const token = await loginAsAdmin();
    const supplier = await app.db("suppliers").first("id");
    const product = await app.db("products").first("id");

    const purchaseResponse = await app.inject({
      method: "POST",
      url: "/api/purchases",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        reference: "PUR-2026-0101",
        supplierId: supplier.id,
        expectedDate: "2026-04-30",
        items: [
          {
            productId: product.id,
            quantity: 1,
            unitPrice: 10000
          }
        ]
      }
    });

    expect(purchaseResponse.statusCode).toBe(201);
    const purchase = purchaseResponse.json();

    const paymentResponse = await app.inject({
      method: "POST",
      url: "/api/payments",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        reference: "PAY-2026-0101",
        purchaseId: purchase.id,
        amount: 6000,
        method: "BANK_TRANSFER",
        paidAt: "2026-04-03"
      }
    });

    expect(paymentResponse.statusCode).toBe(201);
    expect(paymentResponse.json()).toMatchObject({
      reference: "PAY-2026-0101",
      purchaseId: expect.any(Number)
    });

    const overpaymentResponse = await app.inject({
      method: "POST",
      url: "/api/payments",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        reference: "PAY-2026-0102",
        purchaseId: purchase.id,
        amount: 5000,
        method: "CASH",
        paidAt: "2026-04-03"
      }
    });

    expect(overpaymentResponse.statusCode).toBe(400);
    expect(overpaymentResponse.json()).toMatchObject({
      error: "Le paiement depasse le montant de la commande"
    });
  });
});
