import { API_ROUTES } from "./api-routes";

const DEFAULT_BASE_URL = "http://localhost:8000";
const SESSION_STORAGE_KEY = "sigasp-session-token";

export function getApiBaseUrl() {
  return (process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || DEFAULT_BASE_URL).replace(/\/$/, "");
}

export const session = {
  get() {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(SESSION_STORAGE_KEY);
  },
  set(token) {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(SESSION_STORAGE_KEY, token);
  },
  clear() {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  },
};

export async function apiRequest(path, options = {}) {
  const finalOptions = {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  };

  const token = session.get();
  if (token && !finalOptions.headers.Authorization) {
    finalOptions.headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, finalOptions);

  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof body === "object" && body?.message
        ? body.message
        : `API request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.body = body;
    throw error;
  }
  return body;
}

export const api = {
  routes: API_ROUTES,
  get: (path, options) => apiRequest(path, { ...options, method: "GET" }),
  post: (path, body, options) =>
    apiRequest(path, {
      ...options,
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  put: (path, body, options) =>
    apiRequest(path, {
      ...options,
      method: "PUT",
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  patch: (path, body, options) =>
    apiRequest(path, {
      ...options,
      method: "PATCH",
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
};

export const apiClient = {
  async login(payload) {
    return api.post(API_ROUTES.auth.login, payload);
  },
  async signup(payload) {
    return api.post(API_ROUTES.auth.signup, payload);
  },
  async logout() {
    return api.post(API_ROUTES.auth.logout, {});
  },
  async me() {
    return api.get(API_ROUTES.auth.me);
  },
  async dashboard() {
    return api.get(API_ROUTES.dashboard);
  },
  async updateProfile(payload) {
    return api.put(API_ROUTES.auth.me, payload);
  },
  async invoices() {
    return api.get(`${API_PREFIX}/invoices`);
  },
  async invoice(id) {
    return api.get(`${API_PREFIX}/invoices/${encodeURIComponent(id)}`);
  },
};

const API_PREFIX = API_ROUTES.health.live.replace(/\/health\/live$/, "");
