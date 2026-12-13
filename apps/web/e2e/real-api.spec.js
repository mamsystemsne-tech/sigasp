import { randomBytes, randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

const apiBaseUrl = "http://127.0.0.1:3100/api/v1";
let admin;
let viewer;
let financeViewer;
let supplier;
let purchaseRequest;
let purchaseRequestQuoteComparison;
let purchaseOrder;
let product;
let location;
let transfer;
let offlineDevice;
let viewerPassword;
let financeViewerPassword;
let financeJournal;
let financePayment;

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
  expect(admin.user.permissions).toContain("procurement:read");
  expect(admin.user.permissions).toContain("procurement:quotes:create");
  expect(admin.user.permissions).toContain("procurement:award");
  expect(admin.user.permissions).toContain("procurement:orders:read");
  expect(admin.user.permissions).toContain("procurement:receipts:create");
  expect(admin.user.permissions).toContain("procurement:requests:create");
  expect(admin.user.permissions).toContain("procurement:invoices:read");
  expect(admin.user.permissions).toContain("auth:read");
  expect(admin.user.permissions).toContain("auth:mfa:manage");
  expect(admin.user.permissions).toContain("users:mfa:recover");
  expect(admin.user.permissions).toContain("api-keys:manage");
  expect(admin.user.permissions).toContain("workflow:read");
  expect(admin.user.permissions).toContain("offline:sync");
  offlineDevice = await apiRequest("offline/devices", {
    token: admin.accessToken,
    method: "POST",
    body: {
      deviceId: randomUUID(),
      name: "Terminal Offline E2E",
      platform: "Playwright",
      clientVersion: "2.0.0-test",
    },
    expectedStatus: 201,
  });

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
  const destinationWarehouse = await apiRequest("stock/warehouses", {
    method: "POST",
    token: admin.accessToken,
    body: { code: `E2E-${randomUUID()}`, name: "Entrepôt destination E2E" },
    expectedStatus: 201,
  });
  const destinationLocation = await apiRequest("stock/locations", {
    method: "POST",
    token: admin.accessToken,
    body: {
      warehouseId: destinationWarehouse.id,
      code: `DESTINATION-${randomUUID()}`,
      name: "Destination E2E",
    },
    expectedStatus: 201,
  });
  transfer = await apiRequest("transfers", {
    method: "POST",
    token: admin.accessToken,
    body: {
      sourceLocationId: location.id,
      destinationLocationId: destinationLocation.id,
      reason: "Vérification de consultation Web",
      idempotencyKey: randomUUID(),
      lines: [{ productId: product.id, quantity: 1 }],
    },
    expectedStatus: 201,
  });
  supplier = await apiRequest("procurement/suppliers", {
    method: "POST",
    token: admin.accessToken,
    body: { code: `E2E-${randomUUID()}`, name: "Fournisseur Playwright" },
    expectedStatus: 201,
  });
  if (!supplier.isActive) {
    supplier = await apiRequest(`procurement/suppliers/${supplier.id}`, {
      method: "PATCH",
      token: admin.accessToken,
      body: { expectedVersion: supplier.version, isActive: true },
      expectedStatus: 200,
    });
  }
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
  purchaseRequest = request;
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
  purchaseRequestQuoteComparison = await apiRequest(
    `procurement/requests/${request.id}/quote-comparison`,
    { token: admin.accessToken },
  );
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
  expect(viewer.user.permissions).not.toContain("procurement:requests:create");
  expect(viewer.user.permissions).not.toContain("procurement:quotes:create");
  expect(viewer.user.permissions).not.toContain("procurement:award");
  expect(viewer.user.permissions).not.toContain("procurement:receipts:create");
  expect(viewer.user.permissions).toContain("stock:read");
  expect(viewer.user.permissions).toContain("transfers:read");
  expect(viewer.user.permissions).not.toContain("api-keys:manage");
  expect(viewer.user.permissions).not.toContain("auth:mfa:manage");
  expect(viewer.user.permissions).not.toContain("users:mfa:recover");
  expect(viewer.user.permissions).not.toContain("offline:sync");
  expect(viewer.user.permissions).not.toContain("workflow:read");
  await apiRequest("offline/devices", {
    token: viewer.accessToken,
    expectedStatus: 403,
  });
  await apiRequest("procurement/orders", {
    token: viewer.accessToken,
    expectedStatus: 403,
  });
  await apiRequest("auth/api-keys", {
    token: viewer.accessToken,
    expectedStatus: 403,
  });
  await apiRequest("auth/mfa/policy", {
    token: viewer.accessToken,
    expectedStatus: 403,
  });
  await apiRequest("auth/mfa/recovery-requests", {
    token: viewer.accessToken,
    expectedStatus: 403,
  });
  await apiRequest("procurement/suppliers", {
    token: viewer.accessToken,
    expectedStatus: 403,
  });
  const viewerTransfers = await apiRequest("transfers?page=1&pageSize=25", {
    token: viewer.accessToken,
  });
  expect(viewerTransfers.items.some((item) => item.id === transfer.id)).toBe(true);

  const cashAccount = await apiRequest("finance/accounts", {
    token: admin.accessToken,
    method: "POST",
    body: {
      code: `E2E-CASH-${randomUUID().slice(0, 8)}`,
      name: "Caisse E2E",
      accountType: "asset",
    },
    expectedStatus: 201,
  });
  const expenseAccount = await apiRequest("finance/accounts", {
    token: admin.accessToken,
    method: "POST",
    body: {
      code: `E2E-EXP-${randomUUID().slice(0, 8)}`,
      name: "Charge E2E",
      accountType: "expense",
    },
    expectedStatus: 201,
  });
  const financeBudget = await apiRequest("finance/budgets", {
    token: admin.accessToken,
    method: "POST",
    body: {
      code: `E2E-BUD-${randomUUID().slice(0, 8)}`,
      name: "Budget E2E",
      accountId: expenseAccount.id,
      periodStart: "2026-01-01",
      periodEnd: "2026-12-31",
      amount: "1000.00",
    },
    expectedStatus: 201,
  });
  financeJournal = await apiRequest("finance/journals", {
    token: admin.accessToken,
    method: "POST",
    body: {
      transactionDate: "2026-11-14",
      currency: "XOF",
      description: "Écriture consultée par E2E",
      idempotencyKey: randomUUID(),
      lines: [
        { accountId: expenseAccount.id, budgetId: financeBudget.id, debit: "20.25" },
        { accountId: cashAccount.id, credit: "20.25" },
      ],
    },
    expectedStatus: 201,
  });
  financePayment = await apiRequest("finance/payments", {
    token: admin.accessToken,
    method: "POST",
    body: {
      direction: "outgoing",
      paidOn: "2026-11-14",
      currency: "XOF",
      amount: "5.50",
      description: "Paiement consulté par E2E",
      reference: `E2E-${randomUUID()}`,
      cashAccountId: cashAccount.id,
      counterAccountId: expenseAccount.id,
      budgetId: financeBudget.id,
      idempotencyKey: randomUUID(),
    },
    expectedStatus: 201,
  });
  financeViewerPassword = randomBytes(32).toString("base64url");
  const financeViewerEmail = `finance-viewer-${randomUUID()}@example.test`;
  await apiRequest("auth/users", {
    token: admin.accessToken,
    method: "POST",
    body: {
      email: financeViewerEmail,
      displayName: "Lecteur Finance E2E",
      password: financeViewerPassword,
      role: "FINANCE_VIEWER",
    },
    expectedStatus: 201,
  });
  financeViewer = await apiRequest("auth/login", {
    method: "POST",
    body: { tenantCode, email: financeViewerEmail, password: financeViewerPassword },
    expectedStatus: 200,
  });
  expect(financeViewer.user.permissions).toContain("finance:accounts:read");
  expect(financeViewer.user.permissions).toContain("finance:budgets:read");
  expect(financeViewer.user.permissions).toContain("finance:journals:read");
  expect(financeViewer.user.permissions).toContain("finance:payments:read");
  expect(financeViewer.user.permissions).not.toContain("finance:journals:create");
  expect(financeViewer.user.permissions).not.toContain("auth:read");
});

test("affiche le répertoire utilisateurs depuis l'API PostgreSQL sous users:read", async ({ page }) => {
  const result = await apiRequest("auth/users?search=Playwright%20E2E%20Administrator&isActive=true", {
    token: admin.accessToken,
  });
  expect(result.pagination.total).toBe(1);
  expect(result.data[0]).toMatchObject({
    email: process.env.WEB_E2E_ADMIN_EMAIL,
    display_name: "Playwright E2E Administrator",
    is_active: true,
    roles: ["ORG_ADMIN"],
  });
  expect(result.data[0]).not.toHaveProperty("password_hash");
  await signIn(page, {
    tenantCode: process.env.WEB_E2E_ADMIN_TENANT_CODE,
    email: process.env.WEB_E2E_ADMIN_EMAIL,
    password: process.env.WEB_E2E_ADMIN_PASSWORD,
  });
  await page.getByRole("link", { name: "Répertoire utilisateurs", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Répertoire utilisateurs", level: 2 })).toBeVisible();
  await expect(page.getByRole("table", { name: "Utilisateurs du tenant" })).toBeVisible();
  await page.locator("#user-directory-panel input").fill("Playwright E2E Administrator");
  await expect(page.getByText("1 compte(s)")).toBeVisible();
  await expect(page.getByRole("table", { name: "Utilisateurs du tenant" })
    .getByRole("cell", { name: process.env.WEB_E2E_ADMIN_EMAIL, exact: true })).toBeVisible();
});

test("consulte son principal courant et refuse la lecture hors permission", async ({ page }) => {
  const principalRequests = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/v1/auth/me")) {
      principalRequests.push(request.method());
    }
  });
  const responsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/auth/me")
  ));

  await signIn(page, {
    tenantCode: process.env.WEB_E2E_ADMIN_TENANT_CODE,
    email: process.env.WEB_E2E_ADMIN_EMAIL,
    password: process.env.WEB_E2E_ADMIN_PASSWORD,
  });
  const response = await responsePromise;
  expect(response.status()).toBe(200);
  const principal = await response.json();
  expect(principal.sub).toBe(admin.user.id);
  expect(principal.permissions).toContain("auth:read");
  await page.getByRole("link", { name: "Mon accès", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Mon accès", level: 2 })).toBeVisible();
  await expect(page.getByRole("list", { name: "Rôles effectifs" })
    .getByText("ORG_ADMIN", { exact: true })).toBeVisible();
  expect(principalRequests).toEqual(["GET"]);

  await apiRequest("auth/me", { token: financeViewer.accessToken, expectedStatus: 403 });
});

test("vérifie l’état API/PostgreSQL par la route de santé publique", async ({ page }) => {
  let healthRequest;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/v1/health")) {
      healthRequest = {
        method: request.method(),
        authorization: request.headers().authorization,
      };
    }
  });

  await signIn(page, {
    tenantCode: process.env.WEB_E2E_ADMIN_TENANT_CODE,
    email: process.env.WEB_E2E_ADMIN_EMAIL,
    password: process.env.WEB_E2E_ADMIN_PASSWORD,
  });
  await page.getByRole("link", { name: "État des services", exact: true }).click();
  const responsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/health")
  ));
  await page.getByRole("button", { name: "Vérifier maintenant" }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(200);
  const health = await response.json();
  expect(health.status).toBe("ok");
  expect(health.database).toBe("up");
  expect(health.uptime).toEqual(expect.any(Number));
  expect(healthRequest).toEqual({ method: "GET", authorization: undefined });
});

test("enregistre une réception dans NestJS/PostgreSQL avec CORS et idempotence réels", async ({ page }) => {
  let submittedReceipt;
  const offlineRequests = [];
  const invoiceRequests = [];
  const purchaseRequestReads = [];
  const supplierReads = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/offline/")) {
      offlineRequests.push({ method: request.method(), url: request.url() });
    }
    if (request.url().includes("/api/v1/procurement/invoices")) {
      invoiceRequests.push({ method: request.method(), url: request.url() });
    }
    if (request.url().includes("/api/v1/procurement/requests")) {
      purchaseRequestReads.push({ method: request.method(), url: request.url() });
    }
    if (request.url().includes("/api/v1/procurement/suppliers")) {
      supplierReads.push({ method: request.method(), url: request.url() });
    }
  });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible();
  const ordersResponse = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/procurement/orders?")
  ));
  const purchaseRequestsResponse = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/procurement/requests?")
  ));
  const suppliersResponse = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/procurement/suppliers?")
  ));
  const workflowDefinitionsResponse = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/workflows/definitions")
  ));
  const workflowOverdueResponse = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/workflows/overdue")
  ));
  const offlineDevicesResponse = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/offline/devices")
  ));
  const offlineOutboxResponse = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/offline/outbox?")
  ));
  const mfaPolicyResponse = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/auth/mfa/policy")
  ));
  const apiKeysResponse = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/auth/api-keys?")
    && new URL(response.url()).searchParams.get("page") === "1"
    && new URL(response.url()).searchParams.get("limit") === "25"
  ));
  const loginResponse = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/auth/login")
  ));
  await page.getByLabel("Code organisation").fill(process.env.WEB_E2E_ADMIN_TENANT_CODE);
  await page.getByLabel("Adresse e-mail").fill(process.env.WEB_E2E_ADMIN_EMAIL);
  await page.getByLabel("Mot de passe").fill(process.env.WEB_E2E_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();

  const [
    login,
    orders,
    purchaseRequests,
    suppliers,
    definitions,
    overdue,
    devices,
    outbox,
    mfaPolicy,
    apiKeys,
  ] =
    await Promise.all([
      loginResponse,
      ordersResponse,
      purchaseRequestsResponse,
      suppliersResponse,
      workflowDefinitionsResponse,
      workflowOverdueResponse,
      offlineDevicesResponse,
      offlineOutboxResponse,
      mfaPolicyResponse,
      apiKeysResponse,
    ]);
  expect(login.status()).toBe(200);
  expect(login.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  expect(orders.status()).toBe(200);
  expect(orders.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  expect(purchaseRequests.status()).toBe(200);
  expect(purchaseRequests.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  expect(suppliers.status()).toBe(200);
  expect(suppliers.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  expect(definitions.status()).toBe(200);
  expect(definitions.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  expect(overdue.status()).toBe(200);
  expect(overdue.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  expect(devices.status()).toBe(200);
  expect(devices.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  expect(outbox.status()).toBe(200);
  expect(outbox.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  expect(mfaPolicy.status()).toBe(200);
  expect(mfaPolicy.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  const mfaPolicyPayload = await mfaPolicy.json();
  expect(Array.isArray(mfaPolicyPayload.requiredRoles)).toBe(true);
  expect(apiKeys.status()).toBe(200);
  expect(apiKeys.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  const apiKeyPage = await apiKeys.json();
  expect(apiKeyPage.pagination).toMatchObject({ page: 1, limit: 25 });
  expect(apiKeyPage.data.every((key) => (
    !Object.hasOwn(key, "apiKey")
    && !Object.hasOwn(key, "key_hash")
    && !Object.hasOwn(key, "token_hash")
  ))).toBe(true);
  expect(await devices.json()).toEqual(expect.arrayContaining([
    expect.objectContaining({ id: offlineDevice.id, name: "Terminal Offline E2E" }),
  ]));
  expect((await outbox.json()).items).toEqual([]);

  await page.getByRole("link", { name: "Fournisseurs", exact: true }).click();
  const supplierTable = page.getByRole("table", { name: "Répertoire des fournisseurs" });
  await expect(supplierTable.getByRole("cell", { name: supplier.code, exact: true })).toBeVisible();
  await page.getByLabel("État du fournisseur").selectOption("true");
  await page.getByLabel("Code, nom ou e-mail").fill(supplier.code);
  const filteredSuppliersResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/procurement/suppliers?")
    && new URL(response.url()).searchParams.get("active") === "true"
    && new URL(response.url()).searchParams.get("search") === supplier.code
  ));
  await page.getByRole("button", { name: "Filtrer les fournisseurs" }).click();
  const filteredSuppliersResponse = await filteredSuppliersResponsePromise;
  expect(filteredSuppliersResponse.status()).toBe(200);
  expect(filteredSuppliersResponse.headers()["access-control-allow-origin"])
    .toBe("http://localhost:3101");
  await expect(supplierTable.getByRole("cell", { name: supplier.code, exact: true })).toBeVisible();
  expect(supplierReads.length).toBeGreaterThanOrEqual(2);
  expect(supplierReads.every((request) => request.method === "GET")).toBe(true);

  await page.getByRole("link", { name: "Synchronisation hors ligne" }).click();
  await expect(page.getByRole("heading", {
    name: "État de la synchronisation hors ligne",
  })).toBeVisible();
  await expect(page.getByRole("table", { name: "Terminaux hors ligne visibles" })
    .getByRole("cell", { name: "Terminal Offline E2E", exact: true }).first()).toBeVisible();
  await expect(page.getByText("Aucun événement en attente", { exact: true })).toBeVisible();
  expect(offlineRequests.length).toBeGreaterThanOrEqual(2);
  expect(offlineRequests.every((request) => request.method === "GET")).toBe(true);

  await page.getByRole("link", { name: "Clés API", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Clés API", exact: true })).toBeVisible();
  await expect(page.getByText("Aucune clé API", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Politique MFA", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Rôles concernés" })).toBeVisible();
  if (mfaPolicyPayload.requiredRoles.length) {
    for (const role of mfaPolicyPayload.requiredRoles) {
      await expect(page.getByRole("list", { name: "Rôles soumis au MFA obligatoire" })
        .getByText(role, { exact: true })).toBeVisible();
    }
  } else {
    await expect(page.getByText("Aucun rôle configuré", { exact: true })).toBeVisible();
  }

  await page.getByRole("link", { name: "Workflow" }).click();
  await expect(page.getByRole("heading", { name: "Suivi des échéances" })).toBeVisible();
  await expect(page.getByText("Aucune échéance dépassée", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Réceptions de commandes" }).click();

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
  await expect(page.getByRole("table", {
    name: `Réceptions de la commande ${purchaseOrder.orderNumber}`,
  })).toContainText(receiptNumber);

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

  const invoiceNumber = `FAC-E2E-${randomUUID()}`;
  const invoice = await apiRequest("procurement/invoices", {
    method: "POST",
    token: admin.accessToken,
    body: {
      purchaseOrderId: purchaseOrder.id,
      invoiceNumber,
      invoiceDate: new Date().toISOString().slice(0, 10),
      currency: purchaseOrder.currency,
      idempotencyKey: randomUUID(),
      lines: [{
        purchaseOrderLineId: purchaseOrder.lines[0].id,
        quantityInvoiced: "1",
        unitPrice: purchaseOrder.lines[0].unitPrice,
      }],
    },
    expectedStatus: 201,
  });
  expect(invoice.status).toBe("matched");

  await page.getByRole("link", { name: "Factures fournisseurs" }).click();
  await page.getByLabel("Identifiant de commande").fill(purchaseOrder.id);
  const invoiceListResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/procurement/invoices?")
    && response.url().includes(`purchaseOrderId=${purchaseOrder.id}`)
  ));
  await page.getByRole("button", { name: "Filtrer", exact: true }).click();
  expect((await invoiceListResponsePromise).status()).toBe(200);
  const invoiceTable = page.getByRole("table", { name: "Factures fournisseurs" });
  await expect(invoiceTable.getByRole("cell", { name: invoiceNumber, exact: true })).toBeVisible();
  const invoiceDetailResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith(`/api/v1/procurement/invoices/${invoice.id}`)
  ));
  await page.getByRole("button", { name: `Consulter la facture ${invoiceNumber}` }).click();
  expect((await invoiceDetailResponsePromise).status()).toBe(200);
  await expect(page.getByRole("heading", {
    name: "Détail de la facture fournisseur",
  })).toBeVisible();
  await expect(page.getByRole("table", { name: "Lignes et comparaison de la facture" })
    .getByRole("cell", { name: purchaseOrder.lines[0].unitPrice, exact: true }).first())
    .toBeVisible();
  expect(invoiceRequests.length).toBeGreaterThanOrEqual(2);
  expect(invoiceRequests.every((request) => request.method === "GET")).toBe(true);

  await page.getByRole("link", { name: "Demandes d’achat" }).click();
  await page.getByLabel("État de la demande").selectOption("awarded");
  await page.getByLabel("Code ou titre").fill(purchaseRequest.code);
  const filteredRequestsResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/procurement/requests?")
    && new URL(response.url()).searchParams.get("status") === "awarded"
    && new URL(response.url()).searchParams.get("search") === purchaseRequest.code
  ));
  await page.getByRole("button", { name: "Filtrer les demandes" }).click();
  expect((await filteredRequestsResponsePromise).status()).toBe(200);
  const requestTable = page.getByRole("table", { name: "Demandes d’achat" });
  await expect(requestTable.getByRole("cell", { name: purchaseRequest.code, exact: true }))
    .toBeVisible();
  const requestDetailResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith(`/api/v1/procurement/requests/${purchaseRequest.id}`)
  ));
  const requestComparisonResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith(
      `/api/v1/procurement/requests/${purchaseRequest.id}/quote-comparison`,
    )
  ));
  await page.getByRole("button", {
    name: `Consulter la demande ${purchaseRequest.code}`,
  }).click();
  expect((await requestDetailResponsePromise).status()).toBe(200);
  expect((await requestComparisonResponsePromise).status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Détail de la demande d’achat" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Lignes de la demande d’achat" })
    .getByRole("cell", { name: purchaseRequest.lines[0].quantity, exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Comparaison des offres" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Comparaison des offres" }))
    .toContainText(
      `${purchaseRequestQuoteComparison.quotes[0].totalAmount} ${purchaseRequestQuoteComparison.currency}`,
    );
  expect(purchaseRequestReads.length).toBeGreaterThanOrEqual(4);
  expect(purchaseRequestReads.every((request) => request.method === "GET")).toBe(true);
});

test("consulte la file de récupération MFA réelle en lecture seule", async ({ page }) => {
  const recoveryReads = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/v1/auth/mfa/recovery-requests")) {
      recoveryReads.push(request.method());
    }
  });
  const responsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/auth/mfa/recovery-requests")
  ));

  await signIn(page, {
    tenantCode: process.env.WEB_E2E_ADMIN_TENANT_CODE,
    email: process.env.WEB_E2E_ADMIN_EMAIL,
    password: process.env.WEB_E2E_ADMIN_PASSWORD,
  });

  const response = await responsePromise;
  expect(response.status()).toBe(200);
  const requests = await response.json();
  expect(Array.isArray(requests)).toBe(true);
  expect(requests.length).toBeLessThanOrEqual(100);
  expect(requests.every((request) => (
    typeof request.id === "string"
    && typeof request.target_display_name === "string"
    && typeof request.requested_by_display_name === "string"
    && typeof request.case_reference === "string"
    && typeof request.created_at === "string"
    && typeof request.expires_at === "string"
  ))).toBe(true);

  await expect(page.getByRole("link", { name: "Récupérations MFA", exact: true }))
    .toBeVisible();
  await page.getByRole("link", { name: "Récupérations MFA", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Demandes en attente" })).toBeVisible();
  if (requests.length === 0) {
    await expect(page.getByText("Aucune demande en attente", { exact: true })).toBeVisible();
  }
  await expect(page.getByRole("button", { name: /Approuver|Réinitialiser/ })).toHaveCount(0);
  expect(recoveryReads).toEqual(["GET"]);
});

test("limite Procurement et expose les consultations Stock, Lots et Transferts au rôle STOCK_VIEWER", async ({ page }) => {
  const lotsWrites = [];
  const stockWrites = [];
  const warehouseReads = [];
  const locationReads = [];
  const invoiceReads = [];
  const purchaseRequestReads = [];
  const supplierReads = [];
  const apiKeyReads = [];
  const mfaPolicyReads = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/procurement/invoices")) {
      invoiceReads.push(request.method());
    }
    if (request.url().includes("/api/v1/procurement/requests")) {
      purchaseRequestReads.push(request.method());
    }
    if (request.url().includes("/api/v1/procurement/suppliers")) {
      supplierReads.push(request.method());
    }
    if (request.url().includes("/api/v1/auth/api-keys")) {
      apiKeyReads.push(request.method());
    }
    if (request.url().endsWith("/api/v1/auth/mfa/policy")) {
      mfaPolicyReads.push(request.method());
    }
  });
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/lots") && request.method() !== "GET") {
      lotsWrites.push(request.method());
    }
    if (request.url().includes("/api/v1/stock/") && request.method() !== "GET") {
      stockWrites.push(request.method());
    }
    if (request.url().includes("/api/v1/stock/warehouses")) {
      warehouseReads.push({ method: request.method(), url: request.url() });
    }
    if (request.url().includes("/api/v1/stock/locations")) {
      locationReads.push({ method: request.method(), url: request.url() });
    }
  });
  const warehousesResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/stock/warehouses?")
  ));
  const locationsResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/stock/locations?")
    && new URL(response.url()).searchParams.get("pageSize") === "25"
  ));
  const productsResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/stock/products?")
  ));
  const movementsResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/stock/movements?")
  ));
  const transfersResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/transfers?")
  ));
  const lotsResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/lots?")
  ));
  await signIn(page, {
    tenantCode: process.env.WEB_E2E_ADMIN_TENANT_CODE,
    email: viewer.user.email,
    password: viewerPassword,
  });
  const [warehousesResponse, locationsResponse, productsResponse, movementsResponse, transfersResponse, lotsResponse] = await Promise.all([
    warehousesResponsePromise,
    locationsResponsePromise,
    productsResponsePromise,
    movementsResponsePromise,
    transfersResponsePromise,
    lotsResponsePromise,
  ]);
  expect(warehousesResponse.status()).toBe(200);
  expect(locationsResponse.status()).toBe(200);
  expect(productsResponse.status()).toBe(200);
  expect(movementsResponse.status()).toBe(200);
  expect(transfersResponse.status()).toBe(200);
  expect(lotsResponse.status()).toBe(200);
  expect(warehousesResponse.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  expect(locationsResponse.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  expect(productsResponse.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  expect(movementsResponse.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  expect(transfersResponse.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  expect(lotsResponse.headers()["access-control-allow-origin"]).toBe("http://localhost:3101");
  await expect(page.getByRole("link", { name: "État du stock" })).toBeVisible();
  await page.getByRole("link", { name: "État du stock" }).click();
  const productTable = page.getByRole("table", { name: "Catalogue des produits en stock" });
  const movementTable = page.getByRole("table", { name: "Journal des mouvements de stock" });
  const warehouseTable = page.getByRole("table", { name: "Entrepôts du stock" });
  const locationTable = page.getByRole("table", { name: "Emplacements du stock" });
  await expect(warehouseTable.getByRole("cell", { name: "Entrepôt E2E", exact: true }).first()).toBeVisible();
  const inactiveWarehousesResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/stock/warehouses?")
    && new URL(response.url()).searchParams.get("isActive") === "false"
  ));
  await page.getByLabel("État des entrepôts").selectOption("false");
  expect((await inactiveWarehousesResponsePromise).status()).toBe(200);
  await expect(page.getByText("Aucun entrepôt à afficher", { exact: true })).toBeVisible();
  await expect(locationTable.getByRole("cell", { name: location.code, exact: true })).toBeVisible();
  const inactiveLocationsResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/stock/locations?")
    && new URL(response.url()).searchParams.get("isActive") === "false"
  ));
  await page.getByLabel("État des emplacements").selectOption("false");
  expect((await inactiveLocationsResponsePromise).status()).toBe(200);
  await expect(page.getByText("Aucun emplacement à afficher", { exact: true })).toBeVisible();
  await expect(productTable.getByRole("cell", { name: product.sku, exact: true })).toBeVisible();
  await expect(movementTable.getByRole("cell", { name: "Entrée", exact: true })).toBeVisible();
  await page.getByRole("button", {
    name: `Consulter le solde du produit ${product.sku}`,
  }).click();
  await expect(page.getByLabel("Solde global du produit")).toContainText("1 unit");
  await expect(page.getByRole("heading", { name: "Réceptions de commandes" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Factures fournisseurs" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Demandes d’achat" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Fournisseurs", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Clés API", exact: true })).toHaveCount(0);
  await expect(page.getByText(
    "Votre compte doit posséder procurement:orders:read pour consulter les commandes.",
  )).toBeVisible();
  await expect(page.getByRole("button", { name: /Consulter la commande/ })).toHaveCount(0);

  await expect(page.getByRole("link", { name: "Transferts" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Synchronisation hors ligne" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Workflow" })).toHaveCount(0);
  await page.getByRole("link", { name: "Transferts" }).click();
  const transferTable = page.getByRole("table", { name: "Liste des transferts" });
  await expect(transferTable.getByRole("cell", { name: transfer.id, exact: true })).toBeVisible();
  await page.getByRole("button", { name: `Consulter le transfert ${transfer.id}` }).click();
  await expect(page.getByRole("heading", { name: "Détail du transfert" })).toBeVisible();
  await expect(page.getByText("Vérification de consultation Web").first()).toBeVisible();
  await expect(page.getByRole("table", { name: "Lignes du transfert" })
    .getByRole("cell", { name: product.id, exact: true })).toBeVisible();

  await expect(page.getByRole("link", { name: "Lots" })).toBeVisible();
  await page.getByRole("link", { name: "Lots" }).click();
  await expect(page.getByRole("heading", { name: "Traçabilité des lots" })).toBeVisible();
  await expect(page.getByText("Aucun lot à afficher", { exact: true })).toBeVisible();
  expect(lotsWrites).toEqual([]);
  expect(stockWrites).toEqual([]);
  expect(warehouseReads.every((request) => request.method === "GET")).toBe(true);
  expect(warehouseReads.some((request) => (
    new URL(request.url).searchParams.get("isActive") === "false"
  ))).toBe(true);
  expect(locationReads.every((request) => request.method === "GET")).toBe(true);
  expect(locationReads.some((request) => (
    new URL(request.url).searchParams.get("isActive") === "false"
  ))).toBe(true);
  expect(invoiceReads).toEqual([]);
  expect(purchaseRequestReads).toEqual([]);
  expect(supplierReads).toEqual([]);
  expect(apiKeyReads).toEqual([]);
  expect(mfaPolicyReads).toEqual([]);
});

test("expose les consultations comptables au rôle FINANCE_VIEWER sans écriture Web", async ({ page }) => {
  const financeWrites = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/finance/") && request.method() !== "GET") {
      financeWrites.push(request.method());
    }
  });
  const paths = [
    "/api/v1/finance/accounts?",
    "/api/v1/finance/budgets?",
    "/api/v1/finance/journals?",
    "/api/v1/finance/payments?",
  ];
  const listResponses = paths.map((path) => page.waitForResponse((response) => (
    response.request().method() === "GET" && response.url().includes(path)
  )));

  await signIn(page, {
    tenantCode: process.env.WEB_E2E_ADMIN_TENANT_CODE,
    email: financeViewer.user.email,
    password: financeViewerPassword,
  });
  const responses = await Promise.all(listResponses);
  expect(responses.map((response) => response.status())).toEqual([200, 200, 200, 200]);
  expect(responses.every((response) => (
    response.headers()["access-control-allow-origin"] === "http://localhost:3101"
  ))).toBe(true);

  await expect(page.getByRole("link", { name: "Finance" })).toBeVisible();
  await page.getByRole("link", { name: "Finance" }).click();
  await expect(page.getByRole("table", { name: "Plan comptable Finance" })
    .getByRole("cell", { name: "Charge E2E", exact: true }).first()).toBeVisible();
  await expect(page.getByRole("table", { name: "Budgets Finance" })
    .getByRole("cell", { name: "Budget E2E", exact: true }).first()).toBeVisible();
  await expect(page.getByRole("table", { name: "Journaux comptabilisés" })
    .getByRole("cell", { name: "Écriture consultée par E2E", exact: true }).first()).toBeVisible();
  await expect(page.getByRole("table", { name: "Paiements comptabilisés" })
    .getByRole("cell", { name: "Paiement consulté par E2E", exact: true })).toBeVisible();

  const journalDetailPromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith(`/api/v1/finance/journals/${financeJournal.id}`)
  ));
  await page.getByRole("button", {
    name: `Consulter le journal ${financeJournal.id}`,
  }).click();
  expect((await journalDetailPromise).status()).toBe(200);
  await expect(page.getByRole("table", { name: "Lignes du journal" })
    .getByRole("cell", { name: "Charge E2E", exact: true })).toBeVisible();

  const paymentDetailPromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith(`/api/v1/finance/payments/${financePayment.id}`)
  ));
  await page.getByRole("button", {
    name: `Consulter le paiement ${financePayment.id}`,
  }).click();
  expect((await paymentDetailPromise).status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Détail du paiement" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Comptabiliser un paiement" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Annuler par contre-ecriture" })).toHaveCount(0);
  expect(financeWrites).toEqual([]);
});

test("comptabilise et contre-passe un paiement depuis le Web reel", async ({ page }) => {
  const activeAccounts = await apiRequest("finance/accounts?page=1&pageSize=100&accountType=asset&active=true", {
    token: admin.accessToken,
  });
  expect(activeAccounts.items.length).toBeGreaterThan(0);
  expect(activeAccounts.items.every((account) => account.isActive)).toBe(true);
  const inactiveAccounts = await apiRequest("finance/accounts?page=1&pageSize=100&accountType=asset&active=false", {
    token: admin.accessToken,
  });
  expect(inactiveAccounts.items.every((account) => !account.isActive)).toBe(true);
  await signIn(page, {
    tenantCode: process.env.WEB_E2E_ADMIN_TENANT_CODE,
    email: process.env.WEB_E2E_ADMIN_EMAIL,
    password: process.env.WEB_E2E_ADMIN_PASSWORD,
  });
  await page.getByRole("link", { name: "Finance" }).click();
  await page.getByRole("button", { name: "Comptabiliser un paiement" }).click();
  await page.getByLabel("Compte de tresorerie").selectOption(financePayment.cashAccountId);
  await page.getByLabel("Compte de contrepartie").selectOption(financePayment.counterAccountId);
  await page.getByLabel("Date comptable").fill("2026-11-15");
  await page.getByLabel("Budget de charge (facultatif)").selectOption(financePayment.budgetId);
  await page.getByLabel("Montant").fill("1.25");
  await page.getByLabel("Reference (facultative)").fill(`PAY-WEB-${randomUUID()}`);
  await page.getByLabel("Libelle").fill("Paiement cree depuis le Web E2E");

  let submittedPayment;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/api/v1/finance/payments")) {
      submittedPayment = request.postDataJSON();
    }
  });
  const paymentResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST" && response.url().endsWith("/api/v1/finance/payments")
  ));
  await page.locator("#finance-payment-submit").click();
  const paymentResponse = await paymentResponsePromise;
  expect(paymentResponse.status()).toBe(201);
  const createdPayment = await paymentResponse.json();
  expect(submittedPayment).toMatchObject({
    direction: "outgoing",
    paidOn: "2026-11-15",
    amount: "1.25",
    currency: "XOF",
    cashAccountId: financePayment.cashAccountId,
    counterAccountId: financePayment.counterAccountId,
    budgetId: financePayment.budgetId,
    idempotencyKey: expect.stringMatching(/^[0-9a-f-]{36}$/i),
  });
  expect(createdPayment.status).toBe("posted");
  expect(createdPayment.journalEntryId).toBeTruthy();
  await expect(page.getByRole("heading", { name: "Détail du paiement" })).toBeVisible();
  await page.getByRole("button", { name: "Annuler par contre-ecriture" }).click();
  await page.getByLabel("Date de contre-ecriture").fill("2026-11-16");
  await page.locator("#finance-payment-reversal-form").getByLabel("Motif").fill("Contre-ecriture E2E Web");
  await page.getByLabel("Je confirme la contre-ecriture de ce paiement.").check();

  let submittedReversal;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith(`/api/v1/finance/payments/${createdPayment.id}/reverse`)) {
      submittedReversal = request.postDataJSON();
    }
  });
  const reversalResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith(`/api/v1/finance/payments/${createdPayment.id}/reverse`)
  ));
  await page.locator("#finance-payment-reversal-submit").click();
  const reversalResponse = await reversalResponsePromise;
  expect(reversalResponse.status()).toBe(201);
  expect(submittedReversal).toMatchObject({
    reversalDate: "2026-11-16",
    reason: "Contre-ecriture E2E Web",
    idempotencyKey: expect.stringMatching(/^[0-9a-f-]{36}$/i),
  });
  await expect(page.getByText("Contrepassé", { exact: true })).toBeVisible();
});

test("modifie et désactive un fournisseur réel sans perdre son offre historique", async ({ page }) => {
  await signIn(page, {
    tenantCode: process.env.WEB_E2E_ADMIN_TENANT_CODE,
    email: process.env.WEB_E2E_ADMIN_EMAIL,
    password: process.env.WEB_E2E_ADMIN_PASSWORD,
  });
  await page.getByRole("link", { name: "Fournisseurs", exact: true }).click();
  const supplierRow = page.getByRole("row").filter({ hasText: supplier.code });
  await expect(supplierRow).toBeVisible();
  await supplierRow.getByRole("button", { name: "Modifier" }).click();
  await page.locator("#supplier-name").fill("Fournisseur Playwright modifié");
  const updateResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "PATCH"
    && response.url().endsWith(`/api/v1/procurement/suppliers/${supplier.id}`)
  ));
  await page.locator("#supplier-edit-form").getByRole("button", { name: "Enregistrer" }).click();
  const updateResponse = await updateResponsePromise;
  expect(updateResponse.status()).toBe(200);
  expect(await updateResponse.json()).toMatchObject({
    id: supplier.id,
    name: "Fournisseur Playwright modifié",
    version: 2,
  });

  await supplierRow.getByRole("button", { name: "Désactiver" }).click();
  const deactivateResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "DELETE"
    && response.url().includes(`/api/v1/procurement/suppliers/${supplier.id}?`)
  ));
  await page.getByRole("button", { name: "Confirmer la désactivation" }).click();
  const deactivateResponse = await deactivateResponsePromise;
  expect(deactivateResponse.status()).toBe(200);
  expect(await deactivateResponse.json()).toMatchObject({ isActive: false, version: 3 });

  const comparison = await apiRequest(
    `procurement/requests/${purchaseRequest.id}/quote-comparison`,
    { token: admin.accessToken },
  );
  expect(comparison.quotes.map((quote) => quote.id))
    .toContain(purchaseRequestQuoteComparison.quotes[0].id);
});

test("manages Stock reference data through the real API", async ({ page }) => {
  await signIn(page, {
    tenantCode: process.env.WEB_E2E_ADMIN_TENANT_CODE,
    email: process.env.WEB_E2E_ADMIN_EMAIL,
    password: process.env.WEB_E2E_ADMIN_PASSWORD,
  });
  await expect(page.getByRole("link", { name: /stock/i })).toBeVisible();
  await page.locator('a[href="#stock"]').click();

  const suffix = randomUUID().slice(0, 8).toUpperCase();
  const sku = `CRUD-${suffix}`;
  await page.getByRole("button", { name: "Nouveau produit" }).click();
  await page.locator("#stock-product-sku").fill(sku);
  await page.locator("#stock-master-name").fill("Product CRUD");
  const productCreate = page.waitForResponse((response) => (
    response.request().method() === "POST" && response.url().endsWith("/api/v1/stock/products")
  ));
  await page.locator("#stock-product-form button[type=submit]").click();
  const createdProductResponse = await productCreate;
  expect(createdProductResponse.status()).toBe(201);
  const createdProduct = await createdProductResponse.json();
  await page.locator("#stock-product-search").fill(sku);
  await page.getByRole("button", { name: "Rechercher", exact: true }).click();
  const productRow = page.getByRole("table", { name: /Catalogue des produits/ })
    .getByRole("row").filter({ hasText: sku });
  await expect(productRow).toBeVisible();
  await productRow.getByRole("button", { name: "Modifier" }).click();
  await page.locator("#stock-master-name").fill("Product CRUD edited");
  const productUpdate = page.waitForResponse((response) => (
    response.request().method() === "PATCH"
    && response.url().endsWith(`/api/v1/stock/products/${createdProduct.id}`)
  ));
  await page.locator("#stock-product-form").getByRole("button", { name: "Enregistrer" }).click();
  expect((await productUpdate).status()).toBe(200);
  await expect(productRow).toContainText("Product CRUD edited");
  await productRow.getByRole("button", { name: /D.sactiver/ }).click();
  const productDelete = page.waitForResponse((response) => (
    response.request().method() === "DELETE"
    && response.url().includes(`/api/v1/stock/products/${createdProduct.id}?`)
  ));
  await page.getByRole("button", { name: /Confirmer/ }).click();
  expect((await productDelete).status()).toBe(200);

  await page.getByRole("button", { name: /Nouvel entrep/ }).click();
  const warehouseCode = `WH-${suffix}`;
  await page.locator("#stock-warehouse-code").fill(warehouseCode);
  await page.locator("#stock-master-name").fill("Warehouse CRUD");
  const warehouseCreate = page.waitForResponse((response) => (
    response.request().method() === "POST" && response.url().endsWith("/api/v1/stock/warehouses")
  ));
  await page.locator("#stock-warehouse-form button[type=submit]").click();
  const createdWarehouseResponse = await warehouseCreate;
  expect(createdWarehouseResponse.status()).toBe(201);
  const createdWarehouse = await createdWarehouseResponse.json();
  const warehouseRow = page.getByRole("table", { name: /Entrep.*du stock/ })
    .getByRole("row").filter({ hasText: warehouseCode });
  await expect(warehouseRow).toBeVisible();
  await warehouseRow.getByRole("button", { name: "Modifier" }).click();
  await page.locator("#stock-master-name").fill("Warehouse CRUD edited");
  const warehouseUpdate = page.waitForResponse((response) => (
    response.request().method() === "PATCH"
    && response.url().endsWith(`/api/v1/stock/warehouses/${createdWarehouse.id}`)
  ));
  await page.locator("#stock-warehouse-form").getByRole("button", { name: "Enregistrer" }).click();
  expect((await warehouseUpdate).status()).toBe(200);

  await page.getByRole("button", { name: "Nouvel emplacement" }).click();
  const createdWarehouseId = await page.locator("#stock-location-warehouse option")
    .filter({ hasText: warehouseCode }).getAttribute("value");
  expect(createdWarehouseId).toBe(createdWarehouse.id);
  await page.locator("#stock-location-warehouse").selectOption(createdWarehouseId);
  const locationCode = `LOC-${suffix}`;
  await page.locator("#stock-location-code").fill(locationCode);
  await page.locator("#stock-master-name").fill("Location CRUD");
  const locationCreate = page.waitForResponse((response) => (
    response.request().method() === "POST" && response.url().endsWith("/api/v1/stock/locations")
  ));
  await page.locator("#stock-location-form button[type=submit]").click();
  const createdLocationResponse = await locationCreate;
  expect(createdLocationResponse.status()).toBe(201);
  const createdLocation = await createdLocationResponse.json();
  const locationRow = page.getByRole("table", { name: "Emplacements du stock" })
    .getByRole("row").filter({ hasText: locationCode });
  await expect(locationRow).toBeVisible();
  await locationRow.getByRole("button", { name: "Modifier" }).click();
  await page.locator("#stock-master-name").fill("Location CRUD edited");
  const locationUpdate = page.waitForResponse((response) => (
    response.request().method() === "PATCH"
    && response.url().endsWith(`/api/v1/stock/locations/${createdLocation.id}`)
  ));
  await page.locator("#stock-location-form").getByRole("button", { name: "Enregistrer" }).click();
  expect((await locationUpdate).status()).toBe(200);
  await locationRow.getByRole("button", { name: /D.sactiver/ }).click();
  const locationDelete = page.waitForResponse((response) => (
    response.request().method() === "DELETE"
    && response.url().includes(`/api/v1/stock/locations/${createdLocation.id}?`)
  ));
  await page.getByRole("button", { name: /Confirmer/ }).click();
  expect((await locationDelete).status()).toBe(200);

  await warehouseRow.getByRole("button", { name: /D.sactiver/ }).click();
  const warehouseDelete = page.waitForResponse((response) => (
    response.request().method() === "DELETE"
    && response.url().includes(`/api/v1/stock/warehouses/${createdWarehouse.id}?`)
  ));
  await page.getByRole("button", { name: /Confirmer/ }).click();
  expect((await warehouseDelete).status()).toBe(200);
});

test("creates and recalls a lot through the real Web workflow", async ({ page }) => {
  const trackedProduct = await apiRequest("stock/products", {
    method: "POST",
    token: admin.accessToken,
    body: {
      sku: `LOT-${randomUUID()}`,
      name: "Lot Web E2E",
      unit: "unit",
      lotTrackingEnabled: true,
      expiryTrackingEnabled: true,
    },
    expectedStatus: 201,
  });

  await signIn(page, {
    tenantCode: process.env.WEB_E2E_ADMIN_TENANT_CODE,
    email: process.env.WEB_E2E_ADMIN_EMAIL,
    password: process.env.WEB_E2E_ADMIN_PASSWORD,
  });
  await page.locator('a[href="#lots"]').click();
  await page.getByRole("button", { name: "Créer un lot" }).click();
  await page.getByLabel("Produit suivi par lot").selectOption(trackedProduct.id);
  const lotNumber = `LOT-${randomUUID().slice(0, 8)}`;
  await page.getByLabel("Numéro de lot").fill(lotNumber);
  await page.getByLabel("Expire le").fill("2028-12-31");

  const createResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST" && response.url().endsWith("/api/v1/lots")
  ));
  await page.getByRole("button", { name: "Créer le lot" }).click();
  const createResponse = await createResponsePromise;
  expect(createResponse.status()).toBe(201);
  expect(await createResponse.request().postDataJSON()).toMatchObject({
    productId: trackedProduct.id,
    lotNumber,
    expiresOn: "2028-12-31",
  });

  const lotRow = page.getByRole("table", { name: "Liste des lots" })
    .getByRole("row").filter({ hasText: lotNumber });
  await expect(lotRow).toBeVisible();
  await lotRow.getByRole("button", { name: `Consulter le solde du lot ${lotNumber}` }).click();
  await page.getByLabel("Motif du rappel").fill("Rappel fabricant E2E");
  const recallResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && /\/api\/v1\/lots\/[^/]+\/recall$/.test(response.url())
  ));
  await page.getByRole("button", { name: "Confirmer le rappel irréversible" }).click();
  expect((await recallResponsePromise).status()).toBe(201);
  await expect(lotRow.getByText("Rappelé", { exact: true })).toBeVisible();
});

test("crée puis annule un transfert immédiat depuis le Web réel", async ({ page }) => {
  await signIn(page, {
    tenantCode: process.env.WEB_E2E_ADMIN_TENANT_CODE,
    email: process.env.WEB_E2E_ADMIN_EMAIL,
    password: process.env.WEB_E2E_ADMIN_PASSWORD,
  });
  await page.locator('a[href="#transfers"]').click();
  await page.getByRole("button", { name: "Nouveau transfert" }).click();
  await page.getByLabel("Emplacement source").selectOption(location.id);
  const destinationLocationId = await page.getByLabel("Emplacement destination").locator("option").nth(1).getAttribute("value");
  await page.getByLabel("Emplacement destination").selectOption(destinationLocationId);
  await page.getByLabel("Produit 1").selectOption(product.id);
  await page.locator("#transfer-create-form").getByLabel("Motif").fill("Transfert E2E annulé avant exécution");

  const createResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST" && response.url().endsWith("/api/v1/transfers")
  ));
  await page.getByRole("button", { name: "Créer le transfert" }).click();
  const createResponse = await createResponsePromise;
  expect(createResponse.status()).toBe(201);
  const createdTransfer = await createResponse.json();
  await expect(page.getByText("En attente", { exact: true }).last()).toBeVisible();
  await page.getByRole("button", { name: "Annuler le transfert" }).click();
  const cancelResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith(`/api/v1/transfers/${createdTransfer.id}/cancel`)
  ));
  await page.getByRole("button", { name: "Confirmer" }).click();
  expect((await cancelResponsePromise).status()).toBe(201);
  await expect(page.getByText("Annulé", { exact: true }).last()).toBeVisible();
});

test("crée un budget depuis le Web réel avec le montant décimal intact", async ({ page }) => {
  const expenseAccount = await apiRequest("finance/accounts", {
    method: "POST",
    token: admin.accessToken,
    body: {
      code: `E2E-${randomUUID()}`,
      name: "Charge Web E2E",
      accountType: "expense",
    },
    expectedStatus: 201,
  });
  await signIn(page, {
    tenantCode: process.env.WEB_E2E_ADMIN_TENANT_CODE,
    email: process.env.WEB_E2E_ADMIN_EMAIL,
    password: process.env.WEB_E2E_ADMIN_PASSWORD,
  });
  await page.locator('a[href="#finance"]').click();
  await page.getByRole("button", { name: "Créer un budget" }).click();
  const budgetForm = page.locator(".library-form-panel").filter({
    has: page.getByRole("heading", { name: "Créer un budget de charge" }),
  });
  const code = `E2E-${randomUUID().slice(0, 8)}`;
  await budgetForm.getByLabel("Code").fill(code);
  await budgetForm.getByLabel("Nom").fill("Budget Web E2E");
  await budgetForm.getByLabel("Compte de charge").selectOption(expenseAccount.id);
  await budgetForm.getByLabel("Début de période").fill("2027-01-01");
  await budgetForm.getByLabel("Fin de période").fill("2027-12-31");
  await budgetForm.getByLabel("Plafond").fill("321.45");

  const createResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST" && response.url().endsWith("/api/v1/finance/budgets")
  ));
  await budgetForm.getByRole("button", { name: "Créer le budget" }).click();
  const response = await createResponsePromise;
  expect(response.status()).toBe(201);
  expect(await response.request().postDataJSON()).toMatchObject({
    accountId: expenseAccount.id,
    amount: "321.45",
    periodStart: "2027-01-01",
  });
  await expect(page.getByRole("table", { name: "Budgets Finance" }).getByRole("cell", { name: code })).toBeVisible();
});

test("applique une transition Workflow issue du graphe réel depuis le Web", async ({ page }) => {
  const suffix = randomUUID();
  const definition = await apiRequest("workflows/definitions", {
    method: "POST",
    token: admin.accessToken,
    body: {
      code: `WEB-E2E-${suffix}`,
      name: "Workflow transition Web E2E",
      subjectType: "WEB_E2E_WORKFLOW",
      initialState: "pending",
      transitions: [{
        fromState: "pending",
        toState: "approved",
        requiredPermission: "workflow:approve",
        requiresDifferentActor: false,
      }],
    },
    expectedStatus: 201,
  });
  const instance = await apiRequest("workflows/instances", {
    method: "POST",
    token: admin.accessToken,
    body: {
      definitionId: definition.id,
      subjectType: "WEB_E2E_WORKFLOW",
      subjectId: randomUUID(),
      idempotencyKey: randomUUID(),
    },
    expectedStatus: 201,
  });
  await apiRequest(`workflows/instances/${instance.id}/assignments`, {
    method: "POST",
    token: admin.accessToken,
    body: {
      assigneeUserId: admin.user.id,
      reason: "Affectation de qualification E2E",
      idempotencyKey: randomUUID(),
      dueAt: new Date(Date.now() - 60_000).toISOString(),
    },
    expectedStatus: 201,
  });

  await signIn(page, {
    tenantCode: process.env.WEB_E2E_ADMIN_TENANT_CODE,
    email: process.env.WEB_E2E_ADMIN_EMAIL,
    password: process.env.WEB_E2E_ADMIN_PASSWORD,
  });
  await page.locator('a[href="#workflow"]').click();
  await page.getByRole("button", { name: `Consulter l’instance Workflow ${instance.id}` }).click();
  await page.getByLabel("État cible").selectOption("approved");
  await page.locator("#workflow-transition-form").getByLabel("Motif").fill("Validation Web E2E");
  const transitionResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith(`/api/v1/workflows/instances/${instance.id}/transitions`)
  ));
  await page.getByRole("button", { name: "Confirmer la transition" }).click();
  expect((await transitionResponsePromise).status()).toBe(201);
  await expect(page.getByText("approved · version 2")).toBeVisible();
  await expect(page.getByRole("cell", { name: "Validation Web E2E" })).toBeVisible();
});

test("creates a stock-linked Procurement request with decimal strings", async ({ page }) => {
  let quoteSupplier = await apiRequest("procurement/suppliers", {
    token: admin.accessToken,
    method: "POST",
    body: { code: `E2E-QUOTE-${randomUUID()}`, name: "Fournisseur offre E2E" },
    expectedStatus: 201,
  });
  quoteSupplier = await apiRequest(`procurement/suppliers/${quoteSupplier.id}`, {
    token: admin.accessToken,
    method: "PATCH",
    body: { expectedVersion: quoteSupplier.version, isActive: true },
    expectedStatus: 200,
  });
  await apiRequest("procurement/requests", {
    token: viewer.accessToken,
    method: "POST",
    body: {
      code: `DENIED-${randomUUID()}`,
      title: "Denied request role check",
      idempotencyKey: randomUUID(),
      lines: [{ description: "RBAC check", quantity: "1", unit: "unit" }],
    },
    expectedStatus: 403,
  });
  await apiRequest(`procurement/requests/${purchaseRequest.id}/quotes`, {
    token: viewer.accessToken,
    method: "POST",
    body: {
      supplierId: supplier.id,
      quoteReference: `DENIED-${randomUUID()}`,
      currency: "XOF",
      deliveryDays: 1,
      idempotencyKey: randomUUID(),
      lines: [{ requestLineId: purchaseRequest.lines[0].id, unitPrice: "1" }],
    },
    expectedStatus: 403,
  });
  await apiRequest(`procurement/requests/${purchaseRequest.id}/award`, {
    token: viewer.accessToken,
    method: "POST",
    body: { quoteId: "ffffffff-ffff-4fff-8fff-ffffffffffff", idempotencyKey: randomUUID() },
    expectedStatus: 403,
  });
  await signIn(page, {
    tenantCode: process.env.WEB_E2E_ADMIN_TENANT_CODE,
    email: process.env.WEB_E2E_ADMIN_EMAIL,
    password: process.env.WEB_E2E_ADMIN_PASSWORD,
  });
  await page.getByRole("link", { name: "Demandes d’achat" }).click();
  await page.getByRole("button", { name: "Nouvelle demande" }).click();
  const code = `E2E-${randomUUID()}`;
  await page.locator("#purchase-request-code").fill(code);
  await page.locator("#purchase-request-title").fill("Demande créée depuis le Web E2E");
  await page.locator("#purchase-request-currency").fill("XOF");
  await page.locator("#purchase-request-line-0-product").selectOption(product.id);
  await page.locator("#purchase-request-line-0-description").fill("Article non stocké E2E");
  await page.locator("#purchase-request-line-0-quantity").fill("1.250");
  await page.locator("#purchase-request-line-0-price").fill("250.1250");

  let submitted;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/api/v1/procurement/requests")) {
      submitted = request.postDataJSON();
    }
  });
  const responsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/procurement/requests")
  ));
  await page.getByRole("button", { name: "Créer la demande" }).click();
  const requestResponse = await responsePromise;
  expect(requestResponse.status()).toBe(201);
  const createdRequest = await requestResponse.json();
  expect(submitted).toMatchObject({
    code,
    currency: "XOF",
    lines: [{ productId: product.id, description: "Article non stocké E2E", quantity: "1.250", unit: "unit", estimatedUnitPrice: "250.1250" }],
  });
  expect(submitted.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/i);
  await expect(page.getByRole("table", { name: "Demandes d’achat" })
    .getByRole("cell", { name: code.toUpperCase(), exact: true })).toBeVisible();

  await page.getByRole("button", { name: `Consulter la demande ${code.toUpperCase()}` }).click();
  await page.locator("#purchase-quote-supplier").selectOption(quoteSupplier.id);
  const quoteReference = `OFFRE-${randomUUID()}`;
  await page.locator("#purchase-quote-reference").fill(quoteReference);
  await page.locator("#purchase-quote-delivery-days").fill("2");
  await page.locator("#purchase-quote-line-0-price").fill("250.1250");
  let submittedQuote;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith(`/api/v1/procurement/requests/${createdRequest.id}/quotes`)) {
      submittedQuote = request.postDataJSON();
    }
  });
  const quoteResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith(`/api/v1/procurement/requests/${createdRequest.id}/quotes`)
  ));
  await page.locator("#purchase-quote-submit").click();
  expect((await quoteResponsePromise).status()).toBe(201);
  expect(submittedQuote).toMatchObject({
    supplierId: quoteSupplier.id,
    quoteReference,
    currency: "XOF",
    deliveryDays: 2,
    lines: [{ requestLineId: createdRequest.lines[0].id, unitPrice: "250.1250" }],
  });
  expect(submittedQuote.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/i);
  await expect(page.getByRole("heading", { name: `Offre ${quoteReference}` })).toBeVisible();
  await page.getByLabel("Je confirme l'attribution et l'emission de la commande fournisseur.").check();
  const awardResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith(`/api/v1/procurement/requests/${createdRequest.id}/award`)
  ));
  await page.locator("#purchase-award-submit").click();
  const awardResponse = await awardResponsePromise;
  expect(awardResponse.status()).toBe(201);
  expect(await awardResponse.json()).toMatchObject({
    id: createdRequest.id,
    status: "awarded",
    awardedQuoteId: expect.any(String),
    purchaseOrderId: expect.any(String),
    purchaseOrderNumber: expect.stringMatching(/^PO-/),
  });
  await expect(page.getByRole("status").filter({ hasText: /^Commande créée : PO-/ })).toBeVisible();
});

test("synchronise un mouvement Offline dans l'API et PostgreSQL reels", async ({ page }) => {
  await signIn(page, {
    tenantCode: process.env.WEB_E2E_ADMIN_TENANT_CODE,
    email: process.env.WEB_E2E_ADMIN_EMAIL,
    password: process.env.WEB_E2E_ADMIN_PASSWORD,
  });
  await page.getByRole("link", { name: /Synchronisation hors ligne/ }).click();
  await page.getByRole("button", { name: /G.n.rer un gabarit/ }).click();
  const editor = page.locator("#offline-sync-json");
  const batch = JSON.parse(await editor.inputValue());
  expect(batch.deviceId).toBe(offlineDevice.id);
  expect(batch.operations[0].sequence).toBe(1);
  batch.operations[0].payload = {
    productId: product.id,
    operation: "IN",
    quantity: 1,
    locationId: location.id,
    reason: "Mouvement synchronise par E2E PostgreSQL",
  };
  await editor.fill(JSON.stringify(batch, null, 2));
  const syncResponse = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/offline/sync")
  ));
  await page.getByRole("button", { name: /Synchroniser le lot/ }).click();
  const response = await syncResponse;
  expect(response.status()).toBe(201);
  const synced = await response.json();
  expect(synced).toMatchObject({
    batchId: batch.batchId,
    deviceId: offlineDevice.id,
    status: "completed",
    processed: 1,
    results: [expect.objectContaining({
      operationId: batch.operations[0].operationId,
      sequence: 1,
      status: "applied",
    })],
  });
  await expect(page.getByText(/completed.*1\/1/)).toBeVisible();
});
