const bcrypt = require("bcryptjs");

process.env.NODE_ENV = "test";

const app = require("../src/app");

const resetCandidateTables = [
  "subscriptions",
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
    if (db.client.config.client === "sqlite3" || db.client.config.client === "better-sqlite3") {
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
}

async function insertReturning(db, table, data, returningKey = "id") {
  if (db.client.config.client === "sqlite3" || db.client.config.client === "better-sqlite3") {
    const [insertedId] = await db(table).insert(data);
    return db(table).where(returningKey, insertedId).first();
  }

  const [result] = await db(table).insert(data).returning([returningKey]);
  return result;
}

async function seedBaseData(db) {
  const passwordHash = await bcrypt.hash("Admin123!", 12);

  const organization = await insertReturning(db, "organizations", {
    name: "SIGASP Subscription Org",
    country: "NE",
    plan: "BASIC",
    subscription_status: "ACTIVE"
  });

  const admin = await insertReturning(db, "users", {
    full_name: "Administrateur Abonnement",
    email: "subscription-admin@sigasp.local",
    password_hash: passwordHash,
    role: "ADMIN",
    organization_id: organization.id
  }, "id");

  return { organization, admin };
}

async function loginAsAdmin() {
  const response = await app.inject({
    method: "POST",
    url: "/api/auth/login",
    payload: {
      email: "subscription-admin@sigasp.local",
      password: "Admin123!"
    }
  });

  expect(response.statusCode).toBe(200);
  return response.json().token;
}

describe("subscriptions integration", () => {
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

  it("creates an active subscription and returns it via active endpoint", async () => {
    const token = await loginAsAdmin();

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/subscriptions",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        plan: "PREMIUM",
        startDate: "2026-06-01",
        status: "ACTIVE",
        paymentMethod: "CARD",
        monthlyPrice: 299
      }
    });

    expect(createResponse.statusCode).toBe(201);
    const created = createResponse.json();
    expect(created).toMatchObject({
      plan: "PREMIUM",
      status: "ACTIVE",
      paymentMethod: "CARD",
      monthlyPrice: 299
    });

    const activeResponse = await app.inject({
      method: "GET",
      url: "/api/subscriptions/active",
      headers: {
        authorization: `Bearer ${token}`
      }
    });

    expect(activeResponse.statusCode).toBe(200);
    const activeBody = activeResponse.json();
    expect(activeBody.plan).toBe("PREMIUM");
    expect(activeBody.status).toBe("ACTIVE");
    expect(activeBody.paymentMethod).toBe("CARD");
    expect(activeBody.monthlyPrice).toBe(299);
  });

  it("refuses to create a second active subscription for the same organization", async () => {
    const token = await loginAsAdmin();

    await app.inject({
      method: "POST",
      url: "/api/subscriptions",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        plan: "PREMIUM",
        startDate: "2026-06-01",
        status: "ACTIVE",
        paymentMethod: "CARD",
        monthlyPrice: 299
      }
    });

    const duplicateResponse = await app.inject({
      method: "POST",
      url: "/api/subscriptions",
      headers: {
        authorization: `Bearer ${token}`
      },
      payload: {
        plan: "ENTERPRISE",
        startDate: "2026-07-01",
        status: "ACTIVE",
        paymentMethod: "BANK_TRANSFER",
        monthlyPrice: 799
      }
    });

    expect(duplicateResponse.statusCode).toBe(409);
    expect(duplicateResponse.json()).toMatchObject({
      error: expect.stringContaining("Un abonnement actif existe déjà")
    });
  });
});
