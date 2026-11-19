const bcrypt = require("bcryptjs");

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
  "product_channels",
  "product_service_capabilities",
  "products",
  "manufacturers",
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

  const [primaryOrganization] = await db("organizations")
    .insert({
      name: "SIGASP Primary Org",
      country: "NE",
      plan: "BASIC",
      subscription_status: "ACTIVE"
    })
    .returning(["id"]);

  const [secondaryOrganization] = await db("organizations")
    .insert({
      name: "SIGASP Secondary Org",
      country: "BJ",
      plan: "BASIC",
      subscription_status: "ACTIVE"
    })
    .returning(["id"]);

  await db("users").insert({
    full_name: "Administrateur SIGASP",
    email: "admin@sigasp.local",
    password_hash: passwordHash,
    role: "ADMIN",
    organization_id: primaryOrganization.id
  });

  const [supplier] = await db("suppliers")
    .insert({
      code: "SUP-100",
      name: "Supplier Integration",
      email: "supplier.integration@example.com",
      phone: "+23400000100",
      address: "Niamey",
      organization_id: primaryOrganization.id
    })
    .returning(["id"]);

  const [product] = await db("products")
    .insert({
      sku: "PRD-IT-100",
      name: "Switch 24 ports",
      description: "Equipement reseau",
      unit: "piece",
      unit_price: 15000,
      reorder_level: 2,
      organization_id: primaryOrganization.id
    })
    .returning(["id"]);

  const [foreignSupplier] = await db("suppliers")
    .insert({
      code: "SUP-200",
      name: "Supplier Secondary",
      email: "secondary.supplier@example.com",
      phone: "+22900000200",
      address: "Cotonou",
      organization_id: secondaryOrganization.id
    })
    .returning(["id"]);

  const [foreignProduct] = await db("products")
    .insert({
      sku: "PRD-IT-200",
      name: "Serveur secondaire",
      description: "Infra distante",
      unit: "piece",
      unit_price: 45000,
      reorder_level: 1,
      organization_id: secondaryOrganization.id
    })
    .returning(["id"]);

  return {
    primaryOrganization,
    secondaryOrganization,
    supplier,
    product,
    foreignSupplier,
    foreignProduct
  };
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

function decodeToken(token) {
  const [, payload] = token.split(".");
  return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
}

describe("api modules integration", () => {
  let seededData;

  beforeAll(async () => {
    await app.ready();
    await app.db.migrate.latest();
  });

  beforeEach(async () => {
    await resetDatabase(app.db);
    seededData = await seedBaseData(app.db);
  });

  afterAll(async () => {
    await app.close();
  });

  it("covers products full CRUD flow", async () => {
    const token = await loginAsAdmin();

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/products",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        sku: "prd-fw-300",
        name: "Firewall",
        description: "Security appliance",
        unit: "piece",
        unitPrice: 30000,
        reorderLevel: 1
      }
    });

    expect(createResponse.statusCode).toBe(201);
    expect(createResponse.json()).toMatchObject({
      sku: "PRD-FW-300",
      name: "Firewall"
    });

    const createdProduct = createResponse.json();
    const persistedProduct = await app.db("products").where({ id: createdProduct.id }).first("tenant_id");
    expect(Number(persistedProduct.tenant_id)).toBe(Number(decodeToken(token).tenant_id));

    const updateResponse = await app.inject({
      method: "PATCH",
      url: `/api/products/${createdProduct.id}`,
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        name: "Firewall Next Gen",
        reorderLevel: 3
      }
    });

    expect(updateResponse.statusCode).toBe(200);
    expect(updateResponse.json()).toMatchObject({
      id: createdProduct.id,
      name: "Firewall Next Gen",
      reorderLevel: 3
    });

    const deleteResponse = await app.inject({
      method: "DELETE",
      url: `/api/products/${createdProduct.id}`,
      headers: {
        authorization: `Bearer ${token}`
      }
    });

    expect(deleteResponse.statusCode).toBe(200);
    expect(deleteResponse.json()).toEqual({ deleted: true });
  });

  it("returns pending receivings through the dedicated receivings API", async () => {
    const token = await loginAsAdmin();

    await app.db("purchases").insert({
      reference: "PUR-2026-0002",
      supplier_id: seededData.supplier.id,
      status: "PENDING",
      expected_date: "2026-06-01",
      notes: "Réception avancée test",
      total_amount: 5000,
      created_by: 1,
      organization_id: seededData.primaryOrganization.id
    });

    const purchase = await app.db("purchases")
      .where({ reference: "PUR-2026-0002", organization_id: seededData.primaryOrganization.id })
      .first("id");

    await app.db("purchase_items").insert({
      purchase_id: purchase.id,
      organization_id: seededData.primaryOrganization.id,
      product_id: seededData.product.id,
      quantity: 10,
      received_quantity: 0,
      unit_price: 500,
      line_total: 5000
    });

    const listResponse = await app.inject({
      method: "GET",
      url: "/api/receivings",
      headers: {
        authorization: `Bearer ${token}`
      }
    });

    expect(listResponse.statusCode).toBe(200);
    expect(listResponse.json()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: purchase.id,
          reference: "PUR-2026-0002",
          supplierName: "Supplier Integration",
          status: "PENDING"
        })
      ])
    );

    const detailResponse = await app.inject({
      method: "GET",
      url: `/api/receivings/${purchase.id}`,
      headers: {
        authorization: `Bearer ${token}`
      }
    });

    expect(detailResponse.statusCode).toBe(200);
    expect(detailResponse.json()).toMatchObject({
      id: purchase.id,
      reference: "PUR-2026-0002",
      supplierName: "Supplier Integration",
      status: "PENDING"
    });
  });

  it("persists extended MSI product fields and manufacturer relationships", async () => {
    const token = await loginAsAdmin();
    const decodedToken = decodeToken(token);
    await app.db("manufacturers").insert({
      tenant_id: decodedToken.tenant_id,
      organization_id: seededData.primaryOrganization.id,
      name: "Acme Pharma",
      country: "SN",
      who_prequalified: true,
      certification: JSON.stringify({ approved: true })
    });
    const manufacturer = await app.db("manufacturers").where({ name: "Acme Pharma" }).first("id");
    const manufacturerId = manufacturer.id;

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/products",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        sku: "prd-msi-101",
        name: "Vaccin MSI",
        productCode: "MSI-101",
        categoryCode: "VACCINE",
        unit: "dose",
        unitPrice: 4500,
        reorderLevel: 20,
        manufacturerId,
        qualityCategory: "A",
        metadata: { route: "IM" },
        batchTracking: true,
        expiryTracking: true,
        channels: ["centres", "EM"],
        serviceCapabilities: [
          { serviceCode: "injectable", enabled: true },
          { serviceCode: "labo", enabled: false }
        ]
      }
    });

    expect(createResponse.statusCode).toBe(201);
    expect(createResponse.json()).toMatchObject({
      sku: "PRD-MSI-101",
      name: "Vaccin MSI",
      productCode: "MSI-101",
      categoryCode: "VACCINE",
      qualityCategory: "A",
      manufacturerId,
      metadata: { route: "IM" },
      batchTracking: true,
      expiryTracking: true,
      channels: ["EM", "centres"]
    });
    expect(createResponse.json().serviceCapabilities).toEqual([
      { serviceCode: "injectable", enabled: true },
      { serviceCode: "labo", enabled: false }
    ]);

    const createdProduct = createResponse.json();
    const productInDb = await app.db("products").where({ id: createdProduct.id }).first("created_by", "manufacturer_id", "quality_category");
    expect(productInDb.manufacturer_id).toBe(manufacturerId);
    expect(productInDb.quality_category).toBe("A");
    expect(productInDb.created_by).toBeTruthy();

    const manufacturersResponse = await app.inject({
      method: "GET",
      url: "/api/products/manufacturers",
      headers: {
        authorization: `Bearer ${token}`
      }
    });

    expect(manufacturersResponse.statusCode).toBe(200);
    expect(manufacturersResponse.json()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: manufacturerId,
          name: "Acme Pharma",
          whoPrequalified: true
        })
      ])
    );
  });

  it("covers suppliers full CRUD flow", async () => {
    const token = await loginAsAdmin();

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/suppliers",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        code: "sup-xyz01",
        name: "Fournisseur API",
        email: "api.supplier@example.com",
        phone: "+22790000001",
        address: "Niamey"
      }
    });

    expect(createResponse.statusCode).toBe(201);
    expect(createResponse.json()).toMatchObject({
      code: "SUP-XYZ01",
      name: "Fournisseur API"
    });

    const createdSupplier = createResponse.json();

    const updateResponse = await app.inject({
      method: "PATCH",
      url: `/api/suppliers/${createdSupplier.id}`,
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        phone: "+22790000002",
        address: "Dosso"
      }
    });

    expect(updateResponse.statusCode).toBe(200);
    expect(updateResponse.json()).toMatchObject({
      id: createdSupplier.id,
      phone: "+22790000002",
      address: "Dosso"
    });

    const deleteResponse = await app.inject({
      method: "DELETE",
      url: `/api/suppliers/${createdSupplier.id}`,
      headers: {
        authorization: `Bearer ${token}`
      }
    });

    expect(deleteResponse.statusCode).toBe(200);
    expect(deleteResponse.json()).toEqual({ deleted: true });
  });

  it("records stock movements and blocks invalid outgoing quantities", async () => {
    const token = await loginAsAdmin();
    const product = await app.db("products").first("id");

    const inResponse = await app.inject({
      method: "POST",
      url: "/api/stock/entries",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        productId: product.id,
        operation: "IN",
        quantity: 5,
        referenceCode: "STK-IN-001",
        reason: "Initial stock"
      }
    });

    expect(inResponse.statusCode).toBe(201);

    const outResponse = await app.inject({
      method: "POST",
      url: "/api/stock/entries",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        productId: product.id,
        operation: "OUT",
        quantity: 2,
        referenceCode: "STK-OUT-001",
        reason: "Dispatch"
      }
    });

    expect(outResponse.statusCode).toBe(201);

    const insufficientResponse = await app.inject({
      method: "POST",
      url: "/api/stock/entries",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        productId: product.id,
        operation: "OUT",
        quantity: 50,
        referenceCode: "STK-OUT-002",
        reason: "Oversell"
      }
    });

    expect(insufficientResponse.statusCode).toBe(400);
    expect(insufficientResponse.json()).toMatchObject({
      error: "Stock insuffisant"
    });
  });

  it("processes sync batch with applied and conflict results", async () => {
    const token = await loginAsAdmin();
    const existingProduct = await app.db("products").first("id", "updated_at");

    const syncResponse = await app.inject({
      method: "POST",
      url: "/api/sync",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        deviceId: "device-a-1",
        clientVersion: "1.0.0",
        changes: [
          {
            operationId: "node-a-1001",
            tableName: "suppliers",
            operation: "INSERT",
            payload: {
              code: "SUP-SYNC100",
              name: "Supplier Sync",
              email: "sync.supplier@example.com"
            },
            originNode: "node-a"
          },
          {
            operationId: "node-a-1002",
            tableName: "products",
            operation: "UPDATE",
            recordId: existingProduct.id,
            payload: {
              name: "Outdated Local Name"
            },
            updatedAt: "2020-01-01T00:00:00.000Z",
            originNode: "node-a"
          }
        ]
      }
    });

    expect(syncResponse.statusCode).toBe(200);
    expect(syncResponse.json()).toMatchObject({
      processed: 2
    });
    expect(syncResponse.json().results).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          operationId: "node-a-1001",
          status: "applied"
        }),
        expect.objectContaining({
          operationId: "node-a-1002",
          status: "conflict",
          reason: "server-newer"
        })
      ])
    );

    const syncedSupplier = await app.db("suppliers").where({ code: "SUP-SYNC100" }).first();
    expect(syncedSupplier).toBeTruthy();
  });

  it("blocks cross-tenant access to products and suppliers", async () => {
    const token = await loginAsAdmin();
    const { foreignProduct, foreignSupplier, secondaryOrganization } = seededData;

    const productReadResponse = await app.inject({
      method: "GET",
      url: `/api/products/${foreignProduct.id}`,
      headers: {
        authorization: `Bearer ${token}`
      }
    });

    expect(productReadResponse.statusCode).toBe(404);

    const productUpdateResponse = await app.inject({
      method: "PATCH",
      url: `/api/products/${foreignProduct.id}`,
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        name: "Tentative inter-tenant"
      }
    });

    expect(productUpdateResponse.statusCode).toBe(404);

    const supplierDeleteResponse = await app.inject({
      method: "DELETE",
      url: `/api/suppliers/${foreignSupplier.id}`,
      headers: {
        authorization: `Bearer ${token}`
      }
    });

    expect(supplierDeleteResponse.statusCode).toBe(404);

    const visibleProductsResponse = await app.inject({
      method: "GET",
      url: "/api/products",
      headers: {
        authorization: `Bearer ${token}`
      }
    });

    expect(visibleProductsResponse.statusCode).toBe(200);
    expect(visibleProductsResponse.json()).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ id: foreignProduct.id })])
    );

    const foreignProductsInDb = await app
      .db("products")
      .where({ organization_id: secondaryOrganization.id, id: foreignProduct.id });

    expect(foreignProductsInDb).toHaveLength(1);
  });

  it("blocks cross-tenant purchase and payment operations", async () => {
    const token = await loginAsAdmin();
    const { foreignSupplier, foreignProduct, secondaryOrganization } = seededData;

    const purchaseResponse = await app.inject({
      method: "POST",
      url: "/api/purchases",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        reference: "PUR-2026-0900",
        supplierId: foreignSupplier.id,
        items: [
          {
            productId: foreignProduct.id,
            quantity: 1,
            unitPrice: 45000
          }
        ]
      }
    });

    expect(purchaseResponse.statusCode).toBe(404);
    expect(purchaseResponse.json()).toMatchObject({
      error: "Fournisseur introuvable"
    });

    const [foreignPurchase] = await app.db("purchases")
      .insert({
        reference: "PUR-2026-0999",
        supplier_id: foreignSupplier.id,
        status: "PENDING",
        total_amount: 45000,
        organization_id: secondaryOrganization.id
      })
      .returning(["id"]);

    const paymentResponse = await app.inject({
      method: "POST",
      url: "/api/payments",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        reference: "PAY-2026-0999",
        purchaseId: foreignPurchase.id,
        amount: 1000,
        method: "CASH",
        paidAt: "2026-04-03"
      }
    });

    expect(paymentResponse.statusCode).toBe(404);
    expect(paymentResponse.json()).toMatchObject({
      error: "Commande d'achat introuvable"
    });
  });
});
