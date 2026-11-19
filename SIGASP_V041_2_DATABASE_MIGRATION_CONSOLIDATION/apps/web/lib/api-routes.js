/**
 * SIGASP V041.3 — canonical API route registry.
 * Keep route construction in one place; do not hard-code /api/v1 in pages.
 */
export const API_PREFIX = "/api/v1";

export const API_ROUTES = Object.freeze({
  health: {
    live: `${API_PREFIX}/health/live`,
    ready: `${API_PREFIX}/health/ready`,
  },
  auth: {
    signup: `${API_PREFIX}/auth/signup`,
    login: `${API_PREFIX}/auth/login`,
    logout: `${API_PREFIX}/auth/logout`,
    me: `${API_PREFIX}/users/me`,
  },
  dashboard: `${API_PREFIX}/dashboard`,
  procurement: {
    purchaseRequests: `${API_PREFIX}/purchase-requests`,
    purchaseOrders: `${API_PREFIX}/purchase-orders`,
    goodsReceipts: `${API_PREFIX}/goods-receipts`,
  },
  inventory: {
    stock: `${API_PREFIX}/inventory/stock`,
    movements: `${API_PREFIX}/inventory/movements`,
    cump: `${API_PREFIX}/inventory/cump`,
  },
  finance: {
    journals: `${API_PREFIX}/finance/journals`,
    entries: `${API_PREFIX}/finance/journal-entries`,
  },
  audit: {
    events: `${API_PREFIX}/audit/events`,
  },
});
