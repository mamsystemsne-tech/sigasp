const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const app = require("../src/main.js");
const db = require("../src/infrastructure/database/knex");

test("database configuration is loaded from the project .env file", () => {
  const config = require("../knexfile");
  assert.equal(config.client, "pg");
  assert.match(config.connection, /sigasp/);
});

const startServer = () => new Promise((resolve) => {
  const server = app.listen(0, () => resolve(server));
});

test("api v1 health endpoints are exposed", async () => {
  const server = await startServer();
  const port = server.address().port;

  try {
    const health = await fetch(`http://127.0.0.1:${port}/api/v1/health`);
    const ready = await fetch(`http://127.0.0.1:${port}/api/v1/health/ready`);

    assert.equal(health.status, 200);
    assert.equal(ready.status, 200);

    const healthBody = await health.json();
    const readyBody = await ready.json();

    assert.equal(healthBody.status, "ok");
    assert.equal(readyBody.status, "ok");
  } finally {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
});

test("procurement purchase request creation works with auth", async () => {
  const server = await startServer();
  const port = server.address().port;
  const token = jwt.sign({ sub: "user-1", role: "ADMIN" }, process.env.JWT_SECRET || "DEV_ONLY_CHANGE_ME");
  const reference = `PR-AT01-${Date.now()}`;

  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/procurement/purchase-requests`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ reference, description: "Runtime procurement smoke test" })
    });

    assert.equal(response.status, 201, `Expected 201, got ${response.status}: ${await response.text()}`);
    const body = await response.json();
    assert.equal(body.reference, reference);
    assert.equal(body.status, "DRAFT");
  } finally {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
});

test("inventory FEFO issue consumes the earliest-expiring layer", async () => {
  const server = await startServer();
  const port = server.address().port;
  const token = jwt.sign({ sub: "user-1", role: "ADMIN" }, process.env.JWT_SECRET || "DEV_ONLY_CHANGE_ME");
  const sku = `SKU-FEFO-TEST-${Date.now()}`;
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };

  try {
    for (const lot of [
      { quantity: 3, unitCost: 11, expiresAt: "2027-12-31T00:00:00.000Z" },
      { quantity: 3, unitCost: 22, expiresAt: "2027-06-30T00:00:00.000Z" }
    ]) {
      const response = await fetch(`http://127.0.0.1:${port}/api/v1/inventory/receive`, {
        method: "POST",
        headers,
        body: JSON.stringify({ sku, ...lot })
      });
      assert.equal(response.status, 201, `Expected receipt 201, got ${response.status}: ${await response.text()}`);
    }

    const issue = await fetch(`http://127.0.0.1:${port}/api/v1/inventory/issue`, {
      method: "POST",
      headers,
      body: JSON.stringify({ sku, quantity: 1, method: "FEFO" })
    });
    assert.equal(issue.status, 200, `Expected issue 200, got ${issue.status}`);
    const issueBody = await issue.json();
    assert.deepEqual(issueBody, { sku, quantity: 1, cost: 22, method: "FEFO" });

    const layers = await db("inventory_layers").where({ sku }).orderBy("expires_at");
    assert.deepEqual(layers.map((layer) => [Number(layer.quantity_remaining), Number(layer.unit_cost)]), [[2, 22], [3, 11]]);
  } finally {
    await db("inventory_movements").where({ sku }).del();
    await db("inventory_layers").where({ sku }).del();
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
});
