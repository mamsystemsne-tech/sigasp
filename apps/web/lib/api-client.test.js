import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { ApiClient, ApiError } from "./api-client.js";

const originalApiUrl = process.env.NEXT_PUBLIC_SIGASP_API_URL;
process.env.NEXT_PUBLIC_SIGASP_API_URL = "https://api.example.test/api/v1";

test("login sends credentials without cookies and keeps the returned session in memory", async () => {
  let requestOptions;
  const client = new ApiClient(async (_url, options) => {
    requestOptions = options;
    return Response.json({
      accessToken: "access",
      refreshToken: "refresh",
      user: { id: "user-1" },
      mfaEnrollmentRequired: false,
    });
  });

  const session = await client.login({
    tenantCode: "SIGASP",
    email: "user@example.test",
    password: "example-password",
  });

  assert.equal(session.user.id, "user-1");
  assert.equal(requestOptions.credentials, "omit");
  assert.equal(requestOptions.headers.Authorization, undefined);
  await client.request("protected");
  assert.equal(requestOptions.headers.Authorization, "Bearer access");
});

test("API fetch preserves the global receiver required by browser fetch", async () => {
  const client = new ApiClient(function fetchWithGlobalReceiver() {
    assert.equal(this, globalThis);
    return Response.json({ ok: true });
  });

  assert.deepEqual(await client.request("health"), { ok: true });
});

test("current principal reader uses the authenticated identity GET contract", async () => {
  let request;
  const principal = {
    id: "user-1",
    tenantId: "tenant-1",
    email: "user@example.test",
    displayName: "Agent",
    roles: ["STOCK_VIEWER"],
    permissions: ["auth:read", "stock:read"],
    sub: "user-1",
    mfaEnrollmentRequired: false,
    authenticationMethod: "password",
  };
  const client = new ApiClient(async (url, options) => {
    request = { url: new URL(url), method: options.method };
    return Response.json(principal);
  });

  assert.deepEqual(await client.getCurrentPrincipal(), principal);
  assert.equal(request.url.pathname, "/api/v1/auth/me");
  assert.equal(request.method, "GET");
});

test("user provisioning posts only the supported create-user payload", async () => {
  let request;
  const payload = {
    email: "staff@example.test",
    displayName: "Staff Member",
    role: "STOCK_MANAGER",
    password: "StrongInitialPassword123!",
  };
  const client = new ApiClient(async (url, options) => {
    request = { url: new URL(url), method: options.method, body: JSON.parse(options.body) };
    return Response.json({ id: "user-1", email: payload.email, roles: [payload.role] }, { status: 201 });
  });

  const created = await client.createUser(payload);
  assert.equal(request.url.pathname, "/api/v1/auth/users");
  assert.equal(request.method, "POST");
  assert.deepEqual(request.body, payload);
  assert.deepEqual(created, { id: "user-1", email: payload.email, roles: [payload.role] });
});

test("user directory uses the paginated filtered metadata GET contract", async () => {
  let captured;
  const client = new ApiClient(async (url, options) => {
    captured = { url: new URL(url), options };
    return Response.json({ data: [], pagination: { page: 2, limit: 25, total: 26, pages: 2 } });
  });
  const result = await client.listUsers({ page: 2, search: "A B", isActive: false });
  assert.equal(captured.url.pathname, "/api/v1/auth/users");
  assert.equal(captured.url.searchParams.get("page"), "2");
  assert.equal(captured.url.searchParams.get("search"), "A B");
  assert.equal(captured.url.searchParams.get("isActive"), "false");
  assert.equal(captured.options.method, "GET");
  assert.equal(result.pagination.total, 26);
});

test("user directory update sends a versioned PATCH to the tenant user route", async () => {
  let captured;
  const client = new ApiClient(async (url, options) => {
    captured = { url: new URL(url), options, body: JSON.parse(options.body) };
    return Response.json({ id: "user/1", version: 2 });
  });

  const updated = await client.updateUser("user/1", { expectedVersion: 1, displayName: "Updated name" });
  assert.equal(captured.url.pathname, "/api/v1/auth/users/user%2F1");
  assert.equal(captured.options.method, "PATCH");
  assert.deepEqual(captured.body, { expectedVersion: 1, displayName: "Updated name" });
  assert.deepEqual(updated, { id: "user/1", version: 2 });
});

test("password recovery issue sends the existing protected administrator contract", async () => {
  const recoveryToken = randomBytes(32).toString("base64url");
  let captured;
  const client = new ApiClient(async (url, options) => {
    captured = { url: new URL(url), options, body: JSON.parse(options.body) };
    return Response.json({ recoveryToken, expiresAt: "2026-12-23T12:15:00.000Z" });
  });
  client.setSession({ accessToken: "access", refreshToken: "refresh" });

  const result = await client.issuePasswordRecovery("target@example.test", "StrongPassword123!");
  assert.equal(captured.url.pathname, "/api/v1/auth/users/password-recovery");
  assert.equal(captured.options.method, "POST");
  assert.deepEqual(captured.body, { email: "target@example.test", currentPassword: "StrongPassword123!" });
  assert.equal(captured.options.headers.Authorization, "Bearer access");
  assert.equal(result.recoveryToken, recoveryToken);
});

test("password recovery completion is public and does not attach or refresh a session", async () => {
  const recoveryToken = randomBytes(32).toString("base64url");
  let captured;
  const client = new ApiClient(async (url, options) => {
    captured = { url: new URL(url), options, body: JSON.parse(options.body) };
    return Response.json({ recovered: true, sessionsRevoked: true });
  });
  client.setSession({ accessToken: "access", refreshToken: "refresh" });
  const payload = {
    tenantCode: "SIGASP",
    email: "target@example.test",
    recoveryToken,
    password: "StrongNewPassword123!",
  };

  const result = await client.completePasswordRecovery(payload);
  assert.equal(captured.url.pathname, "/api/v1/auth/password-recovery/complete");
  assert.equal(captured.options.method, "POST");
  assert.deepEqual(captured.body, payload);
  assert.equal(captured.options.headers.Authorization, undefined);
  assert.deepEqual(result, { recovered: true, sessionsRevoked: true });
});

test("health reader uses the public GET contract without sending the session token", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), options });
    if (new URL(url).pathname.endsWith("/auth/login")) {
      return Response.json({
        accessToken: "access",
        refreshToken: "refresh",
        user: { id: "user-1" },
        mfaEnrollmentRequired: false,
      });
    }
    return Response.json({ status: "ok", database: "up", uptime: 12.5 });
  });

  await client.login({
    tenantCode: "SIGASP",
    email: "user@example.test",
    password: "example-password",
  });
  assert.deepEqual(await client.getHealth(), {
    status: "ok",
    database: "up",
    uptime: 12.5,
  });
  assert.equal(requests[1].url.pathname, "/api/v1/health");
  assert.equal(requests[1].options.method, "GET");
  assert.equal(requests[1].options.headers.Authorization, undefined);
});

test("API key reader uses the paginated metadata-only GET contract", async () => {
  let request;
  const client = new ApiClient(async (url, options) => {
    request = { url: new URL(url), method: options.method };
    return Response.json({
      data: [],
      pagination: { page: 2, limit: 10, total: 0, pages: 0 },
    });
  });

  const result = await client.listApiKeys(2, 10);

  assert.equal(request.url.pathname, "/api/v1/auth/api-keys");
  assert.equal(request.url.searchParams.get("page"), "2");
  assert.equal(request.url.searchParams.get("limit"), "10");
  assert.equal(request.method, "GET");
  assert.deepEqual(result.pagination, { page: 2, limit: 10, total: 0, pages: 0 });
});

test("API key create and revoke use step-up authenticated POST contracts", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), method: options.method, body: options.body });
    return Response.json({});
  });
  const create = { name: "Robot Stock", permissions: ["stock:read"], expiresInDays: 30, currentPassword: "StrongPassword123!", mfaCode: "123456" };
  const revoke = { currentPassword: "StrongPassword123!", mfaCode: "654321" };
  await client.createApiKey(create);
  await client.revokeApiKey("key/1", revoke);
  assert.equal(requests[0].url.pathname, "/api/v1/auth/api-keys");
  assert.equal(requests[0].method, "POST");
  assert.deepEqual(JSON.parse(requests[0].body), create);
  assert.equal(requests[1].url.pathname, "/api/v1/auth/api-keys/key%2F1/revoke");
  assert.equal(requests[1].method, "POST");
  assert.deepEqual(JSON.parse(requests[1].body), revoke);
});

test("MFA policy reader uses the tenant policy GET contract", async () => {
  let request;
  const client = new ApiClient(async (url, options) => {
    request = { url: new URL(url), method: options.method };
    return Response.json({ requiredRoles: ["ORG_ADMIN"] });
  });

  assert.deepEqual(await client.getMfaPolicy(), { requiredRoles: ["ORG_ADMIN"] });
  assert.equal(request.url.pathname, "/api/v1/auth/mfa/policy");
  assert.equal(request.method, "GET");
});

test("MFA recovery queue reader uses the pending-requests GET contract", async () => {
  let request;
  const client = new ApiClient(async (url, options) => {
    request = { url: new URL(url), method: options.method };
    return Response.json([]);
  });

  assert.deepEqual(await client.listMfaRecoveryRequests(), []);
  assert.equal(request.url.pathname, "/api/v1/auth/mfa/recovery-requests");
  assert.equal(request.method, "GET");
});

test("MFA recovery request and approval use the two-step existing POST contracts", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), options });
    return Response.json({ requestId: "request-1" }, { status: 201 });
  });
  const payload = {
    currentPassword: "StrongPassword123!",
    mfaCode: "123456",
    caseReference: "MFA-2026-0042",
  };

  await client.requestUserMfaRecovery("user/1", payload);
  await client.approveMfaRecoveryRequest("request/1", payload);

  assert.deepEqual(requests.map(({ url, options }) => [url.pathname, options.method]), [
    ["/api/v1/auth/users/user%2F1/mfa/recovery-requests", "POST"],
    ["/api/v1/auth/mfa/recovery-requests/request%2F1/approve", "POST"],
  ]);
  assert.deepEqual(JSON.parse(requests[0].options.body), payload);
  assert.deepEqual(JSON.parse(requests[1].options.body), payload);
});

test("purchase request readers use the filtered list, detail, and quote comparison GET contracts", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), method: options.method });
    return Response.json({});
  });

  await client.listPurchaseRequests(2, "awarded", "request code");
  await client.getPurchaseRequest("request/1");
  await client.getPurchaseRequestQuoteComparison("request/1");

  assert.equal(requests[0].url.pathname, "/api/v1/procurement/requests");
  assert.equal(requests[0].url.searchParams.get("page"), "2");
  assert.equal(requests[0].url.searchParams.get("pageSize"), "25");
  assert.equal(requests[0].url.searchParams.get("status"), "awarded");
  assert.equal(requests[0].url.searchParams.get("search"), "request code");
  assert.equal(requests[1].url.pathname, "/api/v1/procurement/requests/request%2F1");
  assert.equal(
    requests[2].url.pathname,
    "/api/v1/procurement/requests/request%2F1/quote-comparison",
  );
  assert.deepEqual(requests.map((request) => request.method), ["GET", "GET", "GET"]);
});

test("purchase request creation posts the idempotent payload to the contracted route", async () => {
  let request;
  const client = new ApiClient(async (url, options) => {
    request = { url: new URL(url), options };
    return Response.json({ id: "request-1" }, { status: 201 });
  });
  const payload = {
    code: "DA-2026-042",
    title: "Papeterie",
    currency: "XOF",
    idempotencyKey: "stable-key",
    lines: [{ description: "Cahiers", quantity: "2.500", unit: "paquet", estimatedUnitPrice: "150.2500" }],
  };

  assert.deepEqual(await client.createPurchaseRequest(payload), { id: "request-1" });
  assert.equal(request.url.pathname, "/api/v1/procurement/requests");
  assert.equal(request.options.method, "POST");
  assert.deepEqual(JSON.parse(request.options.body), payload);
  assert.equal(typeof JSON.parse(request.options.body).lines[0].quantity, "string");
  assert.equal(typeof JSON.parse(request.options.body).lines[0].estimatedUnitPrice, "string");
});

test("supplier reader uses the paginated search and active GET contract", async () => {
  let request;
  const client = new ApiClient(async (url, options) => {
    request = { url: new URL(url), method: options.method };
    return Response.json({});
  });

  await client.listSuppliers(2, "supplier code", "false", 100);

  assert.equal(request.url.pathname, "/api/v1/procurement/suppliers");
  assert.equal(request.url.searchParams.get("page"), "2");
  assert.equal(request.url.searchParams.get("pageSize"), "100");
  assert.equal(request.url.searchParams.get("search"), "supplier code");
  assert.equal(request.url.searchParams.get("active"), "false");
  assert.equal(request.method, "GET");
});

test("purchase quote writer posts request-line prices and idempotency to the existing route", async () => {
  let request;
  const client = new ApiClient(async (url, options) => {
    request = { url: new URL(url), options };
    return Response.json({ id: "quote-1" }, { status: 201 });
  });
  const payload = {
    supplierId: "supplier-1",
    quoteReference: "Q-2026-1",
    currency: "XOF",
    deliveryDays: 5,
    idempotencyKey: "stable-quote-key",
    lines: [{ requestLineId: "line-1", unitPrice: "125.5000", notes: "" }],
  };

  assert.deepEqual(await client.createPurchaseQuote("request/id", payload), { id: "quote-1" });
  assert.equal(request.url.pathname, "/api/v1/procurement/requests/request%2Fid/quotes");
  assert.equal(request.options.method, "POST");
  assert.deepEqual(JSON.parse(request.options.body), payload);
  assert.equal(typeof JSON.parse(request.options.body).lines[0].unitPrice, "string");
});

test("purchase award writer posts the selected quote and idempotency to the existing route", async () => {
  let request;
  const client = new ApiClient(async (url, options) => {
    request = { url: new URL(url), options };
    return Response.json({ id: "request-1", status: "awarded" });
  });
  const payload = { quoteId: "quote-1", idempotencyKey: "stable-award-key" };
  assert.deepEqual(await client.awardPurchaseQuote("request/id", payload), {
    id: "request-1",
    status: "awarded",
  });
  assert.equal(request.url.pathname, "/api/v1/procurement/requests/request%2Fid/award");
  assert.equal(request.options.method, "POST");
  assert.deepEqual(JSON.parse(request.options.body), payload);
});

test("supplier CRUD methods use the existing create route and versioned update/deactivation contracts", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), options });
    return Response.json({ ok: true });
  });
  const payload = { code: "FOURN-3", name: "Nouveau fournisseur" };

  await client.createSupplier(payload);
  await client.updateSupplier("supplier/1", { expectedVersion: 2, name: "Nom modifié" });
  await client.deactivateSupplier("supplier/1", 3);

  assert.equal(requests[0].url.pathname, "/api/v1/procurement/suppliers");
  assert.equal(requests[0].options.method, "POST");
  assert.deepEqual(JSON.parse(requests[0].options.body), payload);
  assert.equal(requests[1].url.pathname, "/api/v1/procurement/suppliers/supplier%2F1");
  assert.equal(requests[1].options.method, "PATCH");
  assert.deepEqual(JSON.parse(requests[1].options.body), {
    expectedVersion: 2,
    name: "Nom modifié",
  });
  assert.equal(requests[2].url.pathname, "/api/v1/procurement/suppliers/supplier%2F1");
  assert.equal(requests[2].url.searchParams.get("expectedVersion"), "3");
  assert.equal(requests[2].options.method, "DELETE");
});

test("receipt history reader uses pagination and the purchase order filter", async () => {
  let request;
  const client = new ApiClient(async (url, options) => {
    request = { url: new URL(url), method: options.method };
    return Response.json({});
  });

  await client.listReceipts("order/1", 2);

  assert.equal(request.url.pathname, "/api/v1/procurement/receipts");
  assert.equal(request.url.searchParams.get("page"), "2");
  assert.equal(request.url.searchParams.get("pageSize"), "25");
  assert.equal(request.url.searchParams.get("purchaseOrderId"), "order/1");
  assert.equal(request.method, "GET");
});

test("stock readers use the paginated API contracts", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), method: options.method });
    return Response.json({});
  });

  await client.listStockProducts(2, "tea and sugar");
  await client.listStockLocations(3, "false");
  await client.listStockWarehouses(4, "false");
  await client.listStockMovements(3, "OUT");
  await client.getStockBalance("product/1");

  assert.equal(requests[0].url.pathname, "/api/v1/stock/products");
  assert.equal(requests[0].url.searchParams.get("page"), "2");
  assert.equal(requests[0].url.searchParams.get("pageSize"), "25");
  assert.equal(requests[0].url.searchParams.get("search"), "tea and sugar");
  assert.equal(requests[1].url.pathname, "/api/v1/stock/locations");
  assert.equal(requests[1].url.searchParams.get("page"), "3");
  assert.equal(requests[1].url.searchParams.get("pageSize"), "25");
  assert.equal(requests[1].url.searchParams.get("isActive"), "false");
  assert.equal(requests[2].url.pathname, "/api/v1/stock/warehouses");
  assert.equal(requests[2].url.searchParams.get("page"), "4");
  assert.equal(requests[2].url.searchParams.get("pageSize"), "25");
  assert.equal(requests[2].url.searchParams.get("isActive"), "false");
  assert.equal(requests[3].url.pathname, "/api/v1/stock/movements");
  assert.equal(requests[3].url.searchParams.get("operation"), "OUT");
  assert.equal(requests[4].url.pathname, "/api/v1/stock/products/product%2F1/balance");
  assert.deepEqual(requests.map((request) => request.method), ["GET", "GET", "GET", "GET", "GET"]);
});

test("stock master writers use tenant API routes and expected-version contracts", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), options });
    return Response.json({ id: "resource", version: 2 });
  });
  await client.createStockProduct({ sku: "SKU-2", name: "Product" });
  await client.updateStockProduct("product/id", { expectedVersion: 1, name: "New" });
  await client.deactivateStockProduct("product/id", 2);
  await client.createStockWarehouse({ code: "WH-2", name: "Warehouse" });
  await client.updateStockWarehouse("warehouse-id", { expectedVersion: 1, isActive: false });
  await client.deactivateStockWarehouse("warehouse-id", 2);
  await client.createStockLocation({ warehouseId: "warehouse-id", code: "A-2", name: "Location" });
  await client.updateStockLocation("location-id", { expectedVersion: 1, name: "New" });
  await client.deactivateStockLocation("location-id", 2);

  assert.deepEqual(requests.map(({ url, options }) => [url.pathname.replace("/api/v1/", ""), options.method]), [
      ["stock/products", "POST"], ["stock/products/product%2Fid", "PATCH"],
      ["stock/products/product%2Fid", "DELETE"], ["stock/warehouses", "POST"],
      ["stock/warehouses/warehouse-id", "PATCH"], ["stock/warehouses/warehouse-id", "DELETE"],
      ["stock/locations", "POST"], ["stock/locations/location-id", "PATCH"],
      ["stock/locations/location-id", "DELETE"],
    ]);
  assert.equal(requests[2].url.searchParams.get("expectedVersion"), "2");
  assert.equal(requests[5].url.searchParams.get("expectedVersion"), "2");
  assert.equal(requests[8].url.searchParams.get("expectedVersion"), "2");
});

test("stock movement writer posts the idempotent append-only command", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), method: options.method, body: options.body });
    return Response.json({});
  });
  const movement = {
    productId: "product-id",
    locationId: "location-id",
    operation: "IN",
    quantity: 5,
    referenceCode: "REF-01",
    reason: "Inventaire initial",
    idempotencyKey: "movement-key",
    metadata: {},
  };
  await client.recordStockMovement(movement);
  assert.equal(requests[0].url.pathname, "/api/v1/stock/movements");
  assert.equal(requests[0].method, "POST");
  assert.deepEqual(JSON.parse(requests[0].body), movement);
});

test("transfer readers use the paginated list and detail GET contracts", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), method: options.method });
    return Response.json({});
  });

  await client.listTransfers(2, "pending");
  await client.getTransfer("transfer/1");

  assert.equal(requests[0].url.pathname, "/api/v1/transfers");
  assert.equal(requests[0].url.searchParams.get("page"), "2");
  assert.equal(requests[0].url.searchParams.get("pageSize"), "25");
  assert.equal(requests[0].url.searchParams.get("status"), "pending");
  assert.equal(requests[1].url.pathname, "/api/v1/transfers/transfer%2F1");
  assert.deepEqual(requests.map((request) => request.method), ["GET", "GET"]);
});

test("transfer commands use the existing create, execute, and cancel POST contracts", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), method: options.method, body: options.body });
    return Response.json({ id: "transfer-1" });
  });
  const payload = { sourceLocationId: "source", destinationLocationId: "destination", reason: "Rééquilibrage", idempotencyKey: "key-1", lines: [{ productId: "product-1", quantity: 2 }] };

  await client.createTransfer(payload);
  await client.executeTransfer("transfer/1");
  await client.cancelTransfer("transfer/1");

  assert.deepEqual(requests.map(({ url, method }) => [url.pathname, method]), [
    ["/api/v1/transfers", "POST"],
    ["/api/v1/transfers/transfer%2F1/execute", "POST"],
    ["/api/v1/transfers/transfer%2F1/cancel", "POST"],
  ]);
  assert.deepEqual(JSON.parse(requests[0].body), payload);
});

test("workflow readers use the overdue, definitions, and instance GET contracts", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), method: options.method });
    return Response.json([]);
  });

  await client.listWorkflowDefinitions();
  await client.listOverdueWorkflowAssignments();
  await client.getWorkflowInstance("instance/1");

  assert.deepEqual(
    requests.map((request) => request.url.pathname),
    [
      "/api/v1/workflows/definitions",
      "/api/v1/workflows/overdue",
      "/api/v1/workflows/instances/instance%2F1",
    ],
  );
  assert.deepEqual(requests.map((request) => request.method), ["GET", "GET", "GET"]);
});

test("workflow transition uses the existing tenant instance POST contract", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), method: options.method, body: options.body });
    return Response.json({ id: "instance-1" });
  });
  const payload = { toState: "approved", reason: "Contrôle effectué", idempotencyKey: "key-1" };

  await client.transitionWorkflowInstance("instance/1", payload);

  assert.equal(requests[0].url.pathname, "/api/v1/workflows/instances/instance%2F1/transitions");
  assert.equal(requests[0].method, "POST");
  assert.deepEqual(JSON.parse(requests[0].body), payload);
});

test("workflow creation, assignment and delegation use authorized existing routes", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), method: options.method, body: options.body });
    return Response.json({ id: "instance-1" });
  });
  const definition = { code: "PURCHASE_APPROVAL", name: "Approbation achat", subjectType: "PURCHASE_REQUEST", initialState: "draft", transitions: [{ fromState: "draft", toState: "approved", requiredPermission: "workflow:approve", requiresDifferentActor: true }] };
  const instance = { definitionId: "definition-1", subjectType: "PURCHASE_REQUEST", subjectId: "subject-1", metadata: {}, idempotencyKey: "instance-key" };
  const assignment = { assigneeUserId: "user-1", reason: "Affectation", idempotencyKey: "assign-key", dueAt: null };
  const delegation = { assigneeUserId: "user-2", reason: "Relais", idempotencyKey: "delegate-key" };
  await client.createWorkflowDefinition(definition);
  await client.createWorkflowInstance(instance);
  await client.assignWorkflowInstance("instance/1", assignment);
  await client.listWorkflowAssignmentCandidates("instance/1");
  await client.delegateWorkflowInstance("instance/1", delegation);
  assert.deepEqual(requests.map(({ url, method }) => [url.pathname, method]), [
    ["/api/v1/workflows/definitions", "POST"],
    ["/api/v1/workflows/instances", "POST"],
    ["/api/v1/workflows/instances/instance%2F1/assignments", "POST"],
    ["/api/v1/workflows/instances/instance%2F1/assignment-candidates", "GET"],
    ["/api/v1/workflows/instances/instance%2F1/assignments/delegate", "POST"],
  ]);
  assert.deepEqual(JSON.parse(requests[0].body), definition);
  assert.deepEqual(JSON.parse(requests[1].body), instance);
  assert.deepEqual(JSON.parse(requests[2].body), assignment);
  assert.deepEqual(JSON.parse(requests[4].body), delegation);
});

test("lot readers use the paginated filters and location balance GET contracts", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), method: options.method });
    return Response.json({});
  });

  await client.listLots("product/1", 2, "recalled", "2026-12-31");
  await client.getLotBalance("lot/1", "location/1");

  assert.equal(requests[0].url.pathname, "/api/v1/lots");
  assert.equal(requests[0].url.searchParams.get("page"), "2");
  assert.equal(requests[0].url.searchParams.get("pageSize"), "25");
  assert.equal(requests[0].url.searchParams.get("productId"), "product/1");
  assert.equal(requests[0].url.searchParams.get("status"), "recalled");
  assert.equal(requests[0].url.searchParams.get("expiresBefore"), "2026-12-31");
  assert.equal(requests[1].url.pathname, "/api/v1/lots/lot%2F1/balance");
  assert.equal(requests[1].url.searchParams.get("locationId"), "location/1");
  assert.deepEqual(requests.map((request) => request.method), ["GET", "GET"]);
});

test("lot commands use the existing create and recall POST contracts", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), method: options.method, body: options.body });
    return Response.json({});
  });
  const createPayload = { productId: "product-1", lotNumber: "LOT-24", idempotencyKey: "lot-key" };

  await client.createLot(createPayload);
  await client.recallLot("lot/1", { reason: "Retrait fabricant" });

  assert.deepEqual(requests.map(({ url, method }) => [url.pathname, method]), [
    ["/api/v1/lots", "POST"],
    ["/api/v1/lots/lot%2F1/recall", "POST"],
  ]);
  assert.deepEqual(JSON.parse(requests[0].body), createPayload);
  assert.deepEqual(JSON.parse(requests[1].body), { reason: "Retrait fabricant" });
});

test("finance readers use the paginated filters and detail GET contracts", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), method: options.method });
    return Response.json({});
  });

  await client.listFinanceAccounts(2, "expense", "true");
  await client.listFinanceBudgets(3, "account/1", "2026-01-01", "2026-12-31");
  await client.listFinanceJournals(4, "2026-11-01", "2026-11-30", "XOF");
  await client.getFinanceJournal("journal/1");
  await client.listFinancePayments(5, "outgoing", "2026-11-01", "2026-11-30");
  await client.getFinancePayment("payment/1");

  assert.equal(requests[0].url.pathname, "/api/v1/finance/accounts");
  assert.equal(requests[0].url.searchParams.get("page"), "2");
  assert.equal(requests[0].url.searchParams.get("pageSize"), "25");
  assert.equal(requests[0].url.searchParams.get("accountType"), "expense");
  assert.equal(requests[0].url.searchParams.get("active"), "true");
  assert.equal(requests[1].url.pathname, "/api/v1/finance/budgets");
  assert.equal(requests[1].url.searchParams.get("accountId"), "account/1");
  assert.equal(requests[1].url.searchParams.get("from"), "2026-01-01");
  assert.equal(requests[1].url.searchParams.get("to"), "2026-12-31");
  assert.equal(requests[2].url.pathname, "/api/v1/finance/journals");
  assert.equal(requests[2].url.searchParams.get("currency"), "XOF");
  assert.equal(requests[3].url.pathname, "/api/v1/finance/journals/journal%2F1");
  assert.equal(requests[4].url.pathname, "/api/v1/finance/payments");
  assert.equal(requests[4].url.searchParams.get("direction"), "outgoing");
  assert.equal(requests[5].url.pathname, "/api/v1/finance/payments/payment%2F1");
  assert.deepEqual(requests.map((request) => request.method), ["GET", "GET", "GET", "GET", "GET", "GET"]);
});

test("finance budget writer uses the immutable budget create contract and account pagination", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), method: options.method, body: options.body });
    return Response.json({});
  });
  const payload = {
    code: "OFFICE-2027",
    name: "Fournitures 2027",
    accountId: "expense-account",
    periodStart: "2027-01-01",
    periodEnd: "2027-12-31",
    amount: "15000.00",
  };

  await client.listFinanceAccounts(1, "expense", "true", 100);
  await client.createFinanceBudget(payload);

  assert.equal(requests[0].url.searchParams.get("pageSize"), "100");
  assert.equal(requests[0].url.searchParams.get("accountType"), "expense");
  assert.equal(requests[1].url.pathname, "/api/v1/finance/budgets");
  assert.equal(requests[1].method, "POST");
  assert.equal(JSON.parse(requests[1].body).amount, "15000.00");
});

test("finance account and journal creation use their posted API contracts", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), method: options.method, body: options.body });
    return Response.json({ id: "created" });
  });
  const account = { code: "6012", name: "Travel", accountType: "expense" };
  const journal = { transactionDate: "2026-12-06", currency: "XOF", description: "Test", idempotencyKey: "journal-key", lines: [{ accountId: "a", debit: "100.00", credit: "0.00", description: "" }, { accountId: "b", debit: "0.00", credit: "100.00", description: "" }] };
  await client.createFinanceAccount(account);
  await client.createFinanceJournal(journal);
  assert.deepEqual(requests.map(({ url, method }) => [url.pathname, method]), [
    ["/api/v1/finance/accounts", "POST"],
    ["/api/v1/finance/journals", "POST"],
  ]);
  assert.deepEqual(JSON.parse(requests[0].body), account);
  assert.deepEqual(JSON.parse(requests[1].body), journal);
});

test("finance payment commands post immutable payment and reversal contracts", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), options });
    return Response.json({ id: "payment-1" }, { status: 201 });
  });
  const payment = {
    direction: "outgoing",
    paidOn: "2026-12-06",
    currency: "XOF",
    amount: "125.50",
    description: "Reglement fournisseur",
    cashAccountId: "cash-1",
    counterAccountId: "expense-1",
    idempotencyKey: "payment-key",
  };
  const reversal = {
    reversalDate: "2026-12-06",
    reason: "Paiement duplique",
    idempotencyKey: "reversal-key",
  };
  await client.createFinancePayment(payment);
  await client.reverseFinancePayment("payment/1", reversal);
  assert.equal(requests[0].url.pathname, "/api/v1/finance/payments");
  assert.equal(requests[0].options.method, "POST");
  assert.deepEqual(JSON.parse(requests[0].options.body), payment);
  assert.equal(requests[1].url.pathname, "/api/v1/finance/payments/payment%2F1/reverse");
  assert.equal(requests[1].options.method, "POST");
  assert.deepEqual(JSON.parse(requests[1].options.body), reversal);
});

test("offline device and outbox methods use the existing HTTP contracts", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), method: options.method, options });
    return Response.json({});
  });

  await client.listOfflineDevices();
  await client.listOfflineOutbox("device/1", "987654321", 25);
  const registration = { deviceId: "device-id", name: "Terminal", platform: "Android", clientVersion: "2.0.0" };
  await client.registerOfflineDevice(registration);
  await client.revokeOfflineDevice("device/1");
  await client.acknowledgeOfflineOutbox("device/1", 301);
  const batch = { batchId: "batch-id", deviceId: "device/1", clientVersion: "2.0.0", operations: [] };
  await client.syncOfflineBatch(batch);

  assert.equal(requests[0].url.pathname, "/api/v1/offline/devices");
  assert.equal(requests[1].url.pathname, "/api/v1/offline/outbox");
  assert.equal(requests[1].url.searchParams.get("deviceId"), "device/1");
  assert.equal(requests[1].url.searchParams.get("after"), "987654321");
  assert.equal(requests[1].url.searchParams.get("pageSize"), "25");
  assert.equal(requests[2].url.pathname, "/api/v1/offline/devices");
  assert.deepEqual(JSON.parse(requests[2].options.body), registration);
  assert.equal(requests[3].url.pathname, "/api/v1/offline/devices/device%2F1/revoke");
  assert.equal(requests[4].url.pathname, "/api/v1/offline/outbox/ack");
  assert.deepEqual(JSON.parse(requests[4].options.body), { deviceId: "device/1", through: 301 });
  assert.equal(requests[5].url.pathname, "/api/v1/offline/sync");
  assert.deepEqual(JSON.parse(requests[5].options.body), batch);
  assert.deepEqual(requests.map((request) => request.method), ["GET", "GET", "POST", "POST", "POST", "POST"]);
});

test("supplier invoice readers use the paginated filter and detail GET contracts", async () => {
  const requests = [];
  const client = new ApiClient(async (url, options) => {
    requests.push({ url: new URL(url), method: options.method });
    return Response.json({});
  });

  await client.listSupplierInvoices(2, "order/1", "exception_pending");
  await client.getSupplierInvoice("invoice/1");
  await client.createSupplierInvoice({ invoiceNumber: "FAC-001" });
  await client.acceptSupplierInvoiceException("invoice/1");

  assert.equal(requests[0].url.pathname, "/api/v1/procurement/invoices");
  assert.equal(requests[0].url.searchParams.get("page"), "2");
  assert.equal(requests[0].url.searchParams.get("pageSize"), "25");
  assert.equal(requests[0].url.searchParams.get("purchaseOrderId"), "order/1");
  assert.equal(requests[0].url.searchParams.get("status"), "exception_pending");
  assert.equal(requests[1].url.pathname, "/api/v1/procurement/invoices/invoice%2F1");
  assert.equal(requests[2].url.pathname, "/api/v1/procurement/invoices");
  assert.equal(requests[2].method, "POST");
  assert.equal(requests[3].url.pathname, "/api/v1/procurement/invoices/invoice%2F1/accept-exception");
  assert.equal(requests[3].method, "POST");
  assert.deepEqual(requests.map((request) => request.method), ["GET", "GET", "POST", "POST"]);
});

test("parallel unauthorized requests rotate a refresh token only once", async () => {
  let refreshRequests = 0;
  const protectedAuthorization = [];
  const client = new ApiClient(async (url, options) => {
    const pathname = new URL(url).pathname;
    if (pathname.endsWith("/auth/refresh")) {
      refreshRequests += 1;
      await new Promise((resolve) => setTimeout(resolve, 10));
      return Response.json({
        accessToken: "access-new",
        refreshToken: "refresh-new",
      });
    }

    protectedAuthorization.push(options.headers.Authorization);
    if (options.headers.Authorization === "Bearer access-old") {
      return Response.json({ code: "UNAUTHORIZED" }, { status: 401 });
    }

    return Response.json({ ok: true });
  });
  client.setSession({ accessToken: "access-old", refreshToken: "refresh-old" });

  const results = await Promise.all([
    client.request("protected/one"),
    client.request("protected/two"),
  ]);

  assert.equal(refreshRequests, 1);
  assert.deepEqual(results, [{ ok: true }, { ok: true }]);
  const resultAfterRefresh = await client.request("protected/three");
  assert.deepEqual(resultAfterRefresh, { ok: true });
  assert.equal(protectedAuthorization.at(-1), "Bearer access-new");
});

test("HTTP errors preserve safe code and request reference", async () => {
  const client = new ApiClient(async () => Response.json({
    statusCode: 403,
    code: "INSUFFICIENT_PERMISSION",
    message: "Request failed",
    requestId: "request-123",
  }, { status: 403 }));

  await assert.rejects(client.request("protected"), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 403);
    assert.equal(error.code, "INSUFFICIENT_PERMISSION");
    assert.equal(error.requestId, "request-123");
    return true;
  });
});

test.after(() => {
  if (originalApiUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SIGASP_API_URL;
  } else {
    process.env.NEXT_PUBLIC_SIGASP_API_URL = originalApiUrl;
  }
});
