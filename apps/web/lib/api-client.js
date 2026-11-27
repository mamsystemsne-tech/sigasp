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

  async listLocations(page) {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: "100",
      isActive: "true",
    });
    return this.request(`stock/locations?${query}`);
  }

  async listLots(productId, page) {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: "100",
      productId,
      status: "active",
    });
    return this.request(`lots?${query}`);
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
