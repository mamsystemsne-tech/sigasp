import { getApiBaseUrl } from "./api-url.js";

export class ApiError extends Error {
  constructor({ status, code, message, requestId }) {
    super(message || "La requête API a échoué.");
    this.name = "ApiError";
    this.status = status;
    this.code = code || "HTTP_ERROR";
    this.requestId = requestId;
  }
}

export class ApiNetworkError extends Error {
  constructor(cause) {
    super("API inaccessible. Vérifiez son état, l’URL configurée et le CORS.");
    this.name = "ApiNetworkError";
    this.cause = cause;
  }
}

function parseJson(text, status) {
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError({
      status,
      code: "INVALID_API_RESPONSE",
      message: "La réponse de l’API n’est pas un JSON valide.",
    });
  }
}

export class ApiClient {
  #accessToken = null;
  #refreshToken = null;
  #refreshPromise = null;

  constructor(fetchImplementation = globalThis.fetch) {
    if (typeof fetchImplementation !== "function") {
      throw new Error("Fetch n’est pas disponible dans cet environnement.");
    }

    this.fetchImplementation = fetchImplementation;
    this.onSessionExpired = null;
  }

  setSession(session) {
    if (typeof session?.accessToken !== "string"
      || typeof session?.refreshToken !== "string") {
      throw new ApiError({
        code: "INVALID_AUTH_RESPONSE",
        message: "La réponse d’authentification est incomplète.",
      });
    }

    this.#accessToken = session.accessToken;
    this.#refreshToken = session.refreshToken;
  }

  clearSession() {
    this.#accessToken = null;
    this.#refreshToken = null;
  }

  async login(credentials) {
    const session = await this.request("auth/login", {
      method: "POST",
      body: credentials,
      authenticated: false,
      retryAfterRefresh: false,
    });
    this.setSession(session);
    return session;
  }

  async logout() {
    const refreshToken = this.#refreshToken;
    try {
      if (!refreshToken) return { loggedOut: false };
      return await this.request("auth/logout", {
        method: "POST",
        body: { refreshToken },
        authenticated: false,
        retryAfterRefresh: false,
      });
    } finally {
      this.clearSession();
    }
  }

  async getCurrentPrincipal() {
    return this.request("auth/me");
  }

  async createUser(payload) {
    return this.request("auth/users", { method: "POST", body: payload });
  }

  async listUsers({ page = 1, limit = 25, search = "", isActive } = {}) {
    const query = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) query.set("search", search);
    if (isActive !== undefined) query.set("isActive", String(isActive));
    return this.request(`auth/users?${query}`);
  }

  async updateUser(userId, payload) {
    return this.request(`auth/users/${encodeURIComponent(userId)}`, { method: "PATCH", body: payload });
  }

  async issuePasswordRecovery(email, currentPassword) {
    return this.request("auth/users/password-recovery", {
      method: "POST",
      body: { email, currentPassword },
    });
  }

  async completePasswordRecovery(payload) {
    return this.request("auth/password-recovery/complete", {
      method: "POST",
      body: payload,
      authenticated: false,
      retryAfterRefresh: false,
    });
  }

  async getHealth() {
    return this.request("health", {
      authenticated: false,
      retryAfterRefresh: false,
    });
  }

  async startMfaEnrollment(password) {
    return this.request("auth/mfa/enrollment", {
      method: "POST",
      body: { password },
    });
  }

  async enableMfa(code) {
    return this.request("auth/mfa/enable", {
      method: "POST",
      body: { code },
    });
  }

  async listApiKeys(page, limit = 25) {
    const query = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    return this.request(`auth/api-keys?${query}`);
  }

  async createApiKey(payload) {
    return this.request("auth/api-keys", { method: "POST", body: payload });
  }

  async revokeApiKey(keyId, payload) {
    return this.request(`auth/api-keys/${encodeURIComponent(keyId)}/revoke`, { method: "POST", body: payload });
  }

  async getMfaPolicy() {
    return this.request("auth/mfa/policy");
  }

  async listMfaRecoveryRequests() {
    return this.request("auth/mfa/recovery-requests");
  }

  async requestUserMfaRecovery(userId, payload) {
    return this.request(`auth/users/${encodeURIComponent(userId)}/mfa/recovery-requests`, {
      method: "POST",
      body: payload,
    });
  }

  async approveMfaRecoveryRequest(requestId, payload) {
    return this.request(`auth/mfa/recovery-requests/${encodeURIComponent(requestId)}/approve`, {
      method: "POST",
      body: payload,
    });
  }

  async listPurchaseRequests(page, status = "", search = "") {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: "25",
    });
    if (status) query.set("status", status);
    if (search) query.set("search", search);
    return this.request(`procurement/requests?${query}`);
  }

  async createPurchaseRequest(payload) {
    return this.request("procurement/requests", { method: "POST", body: payload });
  }

  async getPurchaseRequest(requestId) {
    return this.request(`procurement/requests/${encodeURIComponent(requestId)}`);
  }

  async getPurchaseRequestQuoteComparison(requestId) {
    return this.request(
      `procurement/requests/${encodeURIComponent(requestId)}/quote-comparison`,
    );
  }

  async createPurchaseQuote(requestId, payload) {
    return this.request(`procurement/requests/${encodeURIComponent(requestId)}/quotes`, {
      method: "POST",
      body: payload,
    });
  }

  async awardPurchaseQuote(requestId, payload) {
    return this.request(`procurement/requests/${encodeURIComponent(requestId)}/award`, {
      method: "POST",
      body: payload,
    });
  }

  async listSuppliers(page, search = "", active = "", pageSize = 25) {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (search) query.set("search", search);
    if (active) query.set("active", active);
    return this.request(`procurement/suppliers?${query}`);
  }

  async createSupplier(payload) {
    return this.request("procurement/suppliers", {
      method: "POST",
      body: payload,
    });
  }

  async updateSupplier(supplierId, payload) {
    return this.request(`procurement/suppliers/${encodeURIComponent(supplierId)}`, {
      method: "PATCH",
      body: payload,
    });
  }

  async deactivateSupplier(supplierId, expectedVersion) {
    const query = new URLSearchParams({ expectedVersion: String(expectedVersion) });
    return this.request(
      `procurement/suppliers/${encodeURIComponent(supplierId)}?${query}`,
      { method: "DELETE" },
    );
  }

  async listPurchaseOrders(page) {
    return this.request(`procurement/orders?${new URLSearchParams({
      page: String(page),
      pageSize: "25",
    })}`);
  }

  async getPurchaseOrder(orderId) {
    return this.request(`procurement/orders/${encodeURIComponent(orderId)}`);
  }

  async listReceipts(orderId, page) {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: "25",
      purchaseOrderId: orderId,
    });
    return this.request(`procurement/receipts?${query}`);
  }

  async listSupplierInvoices(page, purchaseOrderId = "", status = "") {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: "25",
    });
    if (purchaseOrderId) query.set("purchaseOrderId", purchaseOrderId);
    if (status) query.set("status", status);
    return this.request(`procurement/invoices?${query}`);
  }

  async getSupplierInvoice(invoiceId) {
    return this.request(`procurement/invoices/${encodeURIComponent(invoiceId)}`);
  }

  async createSupplierInvoice(payload) {
    return this.request("procurement/invoices", { method: "POST", body: payload });
  }

  async acceptSupplierInvoiceException(invoiceId) {
    return this.request(`procurement/invoices/${encodeURIComponent(invoiceId)}/accept-exception`, { method: "POST" });
  }

  async listLocations(page) {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: "25",
      isActive: "true",
    });
    return this.request(`stock/locations?${query}`);
  }

  async listStockLocations(page, isActive = "", pageSize = 25) {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (isActive) query.set("isActive", isActive);
    return this.request(`stock/locations?${query}`);
  }

  async listStockProducts(page, search = "", pageSize = 25) {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (search) query.set("search", search);
    return this.request(`stock/products?${query}`);
  }

  async listStockWarehouses(page, isActive = "", pageSize = 25) {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (isActive) query.set("isActive", isActive);
    return this.request(`stock/warehouses?${query}`);
  }

  async createStockProduct(payload) {
    return this.request("stock/products", { method: "POST", body: payload });
  }

  async updateStockProduct(productId, payload) {
    return this.request(`stock/products/${encodeURIComponent(productId)}`, { method: "PATCH", body: payload });
  }

  async deactivateStockProduct(productId, expectedVersion) {
    const query = new URLSearchParams({ expectedVersion: String(expectedVersion) });
    return this.request(`stock/products/${encodeURIComponent(productId)}?${query}`, { method: "DELETE" });
  }

  async createStockWarehouse(payload) {
    return this.request("stock/warehouses", { method: "POST", body: payload });
  }

  async updateStockWarehouse(warehouseId, payload) {
    return this.request(`stock/warehouses/${encodeURIComponent(warehouseId)}`, { method: "PATCH", body: payload });
  }

  async deactivateStockWarehouse(warehouseId, expectedVersion) {
    const query = new URLSearchParams({ expectedVersion: String(expectedVersion) });
    return this.request(`stock/warehouses/${encodeURIComponent(warehouseId)}?${query}`, { method: "DELETE" });
  }

  async createStockLocation(payload) {
    return this.request("stock/locations", { method: "POST", body: payload });
  }

  async updateStockLocation(locationId, payload) {
    return this.request(`stock/locations/${encodeURIComponent(locationId)}`, { method: "PATCH", body: payload });
  }

  async deactivateStockLocation(locationId, expectedVersion) {
    const query = new URLSearchParams({ expectedVersion: String(expectedVersion) });
    return this.request(`stock/locations/${encodeURIComponent(locationId)}?${query}`, { method: "DELETE" });
  }

  async recordStockMovement(payload) {
    return this.request("stock/movements", { method: "POST", body: payload });
  }

  async listStockMovements(page, operation = "") {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: "25",
    });
    if (operation) query.set("operation", operation);
    return this.request(`stock/movements?${query}`);
  }

  async getStockBalance(productId) {
    return this.request(
      `stock/products/${encodeURIComponent(productId)}/balance`,
    );
  }

  async listTransfers(page, status = "") {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: "25",
    });
    if (status) query.set("status", status);
    return this.request(`transfers?${query}`);
  }

  async createTransfer(payload) {
    return this.request("transfers", { method: "POST", body: payload });
  }

  async executeTransfer(transferId) {
    return this.request(`transfers/${encodeURIComponent(transferId)}/execute`, { method: "POST" });
  }

  async cancelTransfer(transferId) {
    return this.request(`transfers/${encodeURIComponent(transferId)}/cancel`, { method: "POST" });
  }

  async getTransfer(transferId) {
    return this.request(`transfers/${encodeURIComponent(transferId)}`);
  }

  async listWorkflowDefinitions() {
    return this.request("workflows/definitions");
  }

  async createWorkflowDefinition(payload) {
    return this.request("workflows/definitions", { method: "POST", body: payload });
  }

  async createWorkflowInstance(payload) {
    return this.request("workflows/instances", { method: "POST", body: payload });
  }

  async assignWorkflowInstance(instanceId, payload) {
    return this.request(`workflows/instances/${encodeURIComponent(instanceId)}/assignments`, {
      method: "POST", body: payload,
    });
  }

  async listWorkflowAssignmentCandidates(instanceId) {
    return this.request(`workflows/instances/${encodeURIComponent(instanceId)}/assignment-candidates`);
  }

  async delegateWorkflowInstance(instanceId, payload) {
    return this.request(`workflows/instances/${encodeURIComponent(instanceId)}/assignments/delegate`, {
      method: "POST", body: payload,
    });
  }

  async listOverdueWorkflowAssignments() {
    return this.request("workflows/overdue");
  }

  async getWorkflowInstance(instanceId) {
    return this.request(`workflows/instances/${encodeURIComponent(instanceId)}`);
  }

  async transitionWorkflowInstance(instanceId, payload) {
    return this.request(`workflows/instances/${encodeURIComponent(instanceId)}/transitions`, {
      method: "POST",
      body: payload,
    });
  }

  async listLots(productId = "", page = 1, status = "active", expiresBefore = "", pageSize = 25) {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (productId) query.set("productId", productId);
    if (status) query.set("status", status);
    if (expiresBefore) query.set("expiresBefore", expiresBefore);
    return this.request(`lots?${query}`);
  }

  async createLot(payload) {
    return this.request("lots", { method: "POST", body: payload });
  }

  async recallLot(lotId, payload) {
    return this.request(`lots/${encodeURIComponent(lotId)}/recall`, { method: "POST", body: payload });
  }

  async getLotBalance(lotId, locationId = "") {
    const query = new URLSearchParams();
    if (locationId) query.set("locationId", locationId);
    const suffix = query.size ? `?${query}` : "";
    return this.request(`lots/${encodeURIComponent(lotId)}/balance${suffix}`);
  }

  async listOfflineDevices() {
    return this.request("offline/devices");
  }

  async registerOfflineDevice(payload) {
    return this.request("offline/devices", { method: "POST", body: payload });
  }

  async syncOfflineBatch(payload) {
    return this.request("offline/sync", { method: "POST", body: payload });
  }

  async revokeOfflineDevice(deviceId) {
    return this.request(`offline/devices/${encodeURIComponent(deviceId)}/revoke`, { method: "POST" });
  }

  async acknowledgeOfflineOutbox(deviceId, through) {
    return this.request("offline/outbox/ack", { method: "POST", body: { deviceId, through } });
  }

  async listOfflineOutbox(deviceId, after = "0", pageSize = 50) {
    const query = new URLSearchParams({
      deviceId,
      after: String(after),
      pageSize: String(pageSize),
    });
    return this.request(`offline/outbox?${query}`);
  }

  async listFinanceAccounts(page, accountType = "", active = "", pageSize = 25) {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (accountType) query.set("accountType", accountType);
    if (active) query.set("active", active);
    return this.request(`finance/accounts?${query}`);
  }

  async createFinanceAccount(payload) {
    return this.request("finance/accounts", { method: "POST", body: payload });
  }

  async createFinanceBudget(payload) {
    return this.request("finance/budgets", { method: "POST", body: payload });
  }

  async listFinanceBudgets(page, accountId = "", from = "", to = "", pageSize = 25) {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (accountId) query.set("accountId", accountId);
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    return this.request(`finance/budgets?${query}`);
  }

  async listFinanceJournals(page, from = "", to = "", currency = "") {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: "25",
    });
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    if (currency) query.set("currency", currency);
    return this.request(`finance/journals?${query}`);
  }

  async getFinanceJournal(journalId) {
    return this.request(`finance/journals/${encodeURIComponent(journalId)}`);
  }

  async createFinanceJournal(payload) {
    return this.request("finance/journals", { method: "POST", body: payload });
  }

  async listFinancePayments(page, direction = "", from = "", to = "") {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: "25",
    });
    if (direction) query.set("direction", direction);
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    return this.request(`finance/payments?${query}`);
  }

  async getFinancePayment(paymentId) {
    return this.request(`finance/payments/${encodeURIComponent(paymentId)}`);
  }

  async createFinancePayment(payload) {
    return this.request("finance/payments", { method: "POST", body: payload });
  }

  async reverseFinancePayment(paymentId, payload) {
    return this.request(`finance/payments/${encodeURIComponent(paymentId)}/reverse`, {
      method: "POST",
      body: payload,
    });
  }

  async createReceipt(orderId, payload) {
    return this.request(`procurement/orders/${encodeURIComponent(orderId)}/receipts`, {
      method: "POST",
      body: payload,
    });
  }

  async request(path, {
    method = "GET",
    body,
    authenticated = true,
    retryAfterRefresh = true,
  } = {}) {
    const baseUrl = getApiBaseUrl();
    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (authenticated && this.#accessToken) {
      headers.Authorization = `Bearer ${this.#accessToken}`;
    }

    let response;
    try {
      response = await this.fetchImplementation.call(globalThis, `${baseUrl}/${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        credentials: "omit",
        cache: "no-store",
      });
    } catch (error) {
      throw new ApiNetworkError(error);
    }

    if (response.status === 401
      && authenticated
      && retryAfterRefresh
      && this.#refreshToken) {
      await this.refreshSession();
      return this.request(path, {
        method,
        body,
        authenticated,
        retryAfterRefresh: false,
      });
    }

    const payload = parseJson(await response.text(), response.status);
    if (!response.ok) {
      throw new ApiError({
        status: response.status,
        code: payload?.code,
        message: payload?.message,
        requestId: payload?.requestId,
      });
    }

    return payload;
  }

  async refreshSession() {
    if (this.#refreshPromise) return this.#refreshPromise;
    if (!this.#refreshToken) {
      throw new ApiError({
        status: 401,
        code: "INVALID_REFRESH_TOKEN",
        message: "La session a expiré. Veuillez vous reconnecter.",
      });
    }

    const refreshToken = this.#refreshToken;
    this.#refreshPromise = this.request("auth/refresh", {
      method: "POST",
      body: { refreshToken },
      authenticated: false,
      retryAfterRefresh: false,
    })
      .then((session) => {
        this.setSession(session);
        return session;
      })
      .catch((error) => {
        this.clearSession();
        this.onSessionExpired?.(error);
        throw error;
      })
      .finally(() => {
        this.#refreshPromise = null;
      });

    return this.#refreshPromise;
  }
}
