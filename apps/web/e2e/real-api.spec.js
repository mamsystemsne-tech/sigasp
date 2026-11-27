import { randomBytes, randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

const apiBaseUrl = "http://127.0.0.1:3100/api/v1";
let admin;
let viewer;
let purchaseOrder;
let product;
let location;
let viewerPassword;

async function apiRequest(path, {
  token,
  method = "GET",
  body,
  expectedStatus = 200,
} = {}) {
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(`${apiBaseUrl}/${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await response.json();
  expect(
    response.status,
    `${method} ${path} failed with ${payload.code || response.statusText}`,
  ).toBe(expectedStatus);
  return payload;
}

async function signIn(page, credentials) {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible();
  const loginResponse = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/auth/login")
  ));
  await page.getByLabel("Code organisation").fill(credentials.tenantCode);
  await page.getByLabel("Adresse e-mail").fill(credentials.email);
  await page.getByLabel("Mot de passe").fill(credentials.password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  const response = await loginResponse;
  if (!response.ok()) {
    throw new Error(`Login réel HTTP ${response.status()}: ${await response.text()}`);
  }
}

test.beforeAll(async () => {
  const tenantCode = process.env.WEB_E2E_ADMIN_TENANT_CODE;
  const adminEmail = process.env.WEB_E2E_ADMIN_EMAIL;
  const adminPassword = process.env.WEB_E2E_ADMIN_PASSWORD;
  if (!tenantCode || !adminEmail || !adminPassword) {
    throw new Error("Les identifiants volatils de l’administrateur E2E sont absents.");
  }

  admin = await apiRequest("auth/login", {
    method: "POST",
    body: { tenantCode, email: adminEmail, password: adminPassword },
    expectedStatus: 200,
  });
  expect(admin.user.roles).toContain("ORG_ADMIN");
  expect(admin.user.permissions).toContain("procurement:orders:read");
  expect(admin.user.permissions).toContain("procurement:receipts:create");

  const warehouse = await apiRequest("stock/warehouses", {
    method: "POST",
    token: admin.accessToken,
    body: { code: `E2E-${randomUUID()}`, name: "Entrepôt E2E" },
    expectedStatus: 201,
  });
  location = await apiRequest("stock/locations", {
    method: "POST",
    token: admin.accessToken,
    body: {
      warehouseId: warehouse.id,
      code: `RECEPTION-${randomUUID()}`,
      name: "Réception E2E",
    },
    expectedStatus: 201,
  });
  product = await apiRequest("stock/products", {
    method: "POST",
    token: admin.accessToken,
    body: {
      sku: `E2E-${randomUUID()}`,
      name: "Produit Playwright",
      unit: "unit",
    },
    expectedStatus: 201,
  });
  const supplier = await apiRequest("procurement/suppliers", {
    method: "POST",
    token: admin.accessToken,
    body: { code: `E2E-${randomUUID()}`, name: "Fournisseur Playwright" },
    expectedStatus: 201,
  });
  const request = await apiRequest("procurement/requests", {
    method: "POST",
    token: admin.accessToken,
    body: {
      code: `E2E-${randomUUID()}`,
      title: "Demande Playwright",
      currency: "XOF",
      idempotencyKey: randomUUID(),
      lines: [{
        productId: product.id,
        description: "Produit de test navigateur",
        quantity: "2",
        unit: "unit",
        estimatedUnitPrice: "125",
      }],
    },
    expectedStatus: 201,
  });
  const quote = await apiRequest(`procurement/requests/${request.id}/quotes`, {
    method: "POST",
    token: admin.accessToken,
    body: {
      supplierId: supplier.id,
      quoteReference: `OFFRE-${randomUUID()}`,
      currency: "XOF",
      deliveryDays: 2,
      idempotencyKey: randomUUID(),
      lines: [{ requestLineId: request.lines[0].id, unitPrice: "125" }],
    },
    expectedStatus: 201,
  });
  const awarded = await apiRequest(`procurement/requests/${request.id}/award`, {
    method: "POST",
    token: admin.accessToken,
    body: { quoteId: quote.id, idempotencyKey: randomUUID() },
    expectedStatus: 201,
  });
  purchaseOrder = await apiRequest(`procurement/orders/${awarded.purchaseOrderId}`, {
    token: admin.accessToken,
  });

  viewerPassword = randomBytes(32).toString("base64url");
  const viewerEmail = `viewer-${randomUUID()}@example.test`;
  await apiRequest("auth/users", {
    method: "POST",
    token: admin.accessToken,
    body: {
      email: viewerEmail,
      displayName: "Lecteur E2E",
      password: viewerPassword,
      role: "STOCK_VIEWER",
    },
    expectedStatus: 201,
  });
  viewer = await apiRequest("auth/login", {
    method: "POST",
    body: { tenantCode, email: viewerEmail, password: viewerPassword },
    expectedStatus: 200,
  });
  expect(viewer.user.permissions).not.toContain("procurement:orders:read");
  expect(viewer.user.permissions).not.toContain("procurement:receipts:create");
  await apiRequest("procurement/orders", {
    token: viewer.accessToken,
    expectedStatus: 403,
  });
});

test("enregistre une réception dans NestJS/PostgreSQL avec CORS et idempotence réels", async ({ page }) => {
  let submittedReceipt;
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible();
  const ordersResponse = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/procurement/orders?")
  ));
  const loginResponse = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/auth/login")
  ));
  await page.getByLabel("Code organisation").fill(process.env.WEB_E2E_ADMIN_TENANT_CODE);
  await page.getByLabel("Adresse e-mail").fill(process.env.WEB_E2E_ADMIN_EMAIL);
  await page.getByLabel("Mot de passe").fill(process.env.WEB_E2E_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();

  const [login, orders] = await Promise.all([loginResponse, ordersResponse]);
  expect(login.status()).toBe(200);
  expect(login.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  expect(orders.status()).toBe(200);
  expect(orders.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");

  await expect(page.getByRole("heading", { name: "Réceptions de commandes" })).toBeVisible();
  await page.getByRole("button", {
    name: `Consulter la commande ${purchaseOrder.orderNumber}`,
  }).click();
  await expect(page.getByRole("heading", { name: "Détail de la commande" })).toBeVisible();
  await expect(page.getByRole("heading", { name: purchaseOrder.orderNumber })).toBeVisible();

  const receiptPath = `/api/v1/procurement/orders/${purchaseOrder.id}/receipts`;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith(receiptPath)) {
      submittedReceipt = request.postDataJSON();
    }
  });
  const receiptResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith(receiptPath)
  ));
  const receiptNumber = `REC-E2E-${randomUUID()}`;
  await page.getByLabel("Référence de réception").fill(receiptNumber);
  await page.getByLabel("Date de réception").fill(new Date().toISOString().slice(0, 10));
  await page.getByLabel("Quantité reçue · ligne 1").fill("1");
  await page.getByLabel("Emplacement physique").selectOption(location.id);
  await page.getByLabel("Je confirme les quantités, emplacements et lots saisis.").check();
  await page.getByRole("button", { name: "Enregistrer la réception" }).click();

  const receiptResponse = await receiptResponsePromise;
  expect(receiptResponse.status()).toBe(201);
  const createdReceipt = await receiptResponse.json();
  expect(submittedReceipt).toMatchObject({
    receiptNumber,
    lines: [{
      purchaseOrderLineId: purchaseOrder.lines[0].id,
      quantityReceived: "1",
      locationId: location.id,
    }],
  });
  expect(submittedReceipt.idempotencyKey).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  );
  await expect(page.getByRole("status").filter({ hasText: receiptNumber })).toBeVisible();

  const replay = await apiRequest(
    `procurement/orders/${purchaseOrder.id}/receipts`,
    {
      method: "POST",
      token: admin.accessToken,
      body: submittedReceipt,
      expectedStatus: 201,
    },
  );
  expect(replay.id).toBe(createdReceipt.id);

  const receipts = await apiRequest(
    `procurement/receipts?page=1&pageSize=25&purchaseOrderId=${purchaseOrder.id}`,
    { token: admin.accessToken },
  );
  expect(receipts.totalItems).toBe(1);
  const balance = await apiRequest(
    `stock/products/${product.id}/balance?locationId=${location.id}`,
    { token: admin.accessToken },
  );
  expect(balance.balance).toBe(1);
});

test("masque les actions UI pour un compte réel sans permission Procurement", async ({ page }) => {
  await signIn(page, {
    tenantCode: process.env.WEB_E2E_ADMIN_TENANT_CODE,
    email: viewer.user.email,
    password: viewerPassword,
  });
  await expect(page.getByRole("heading", { name: "Réceptions de commandes" })).toBeVisible();
  await expect(page.getByText(
    "Votre compte doit posséder procurement:orders:read pour consulter les commandes.",
  )).toBeVisible();
  await expect(page.getByRole("button", { name: /Consulter la commande/ })).toHaveCount(0);
});
