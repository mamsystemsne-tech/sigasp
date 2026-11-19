import { api } from "./api";

export const sigaspApi = {
  getCurrentUser: () => api.get(api.routes.auth.me),
  listPurchaseRequests: () => api.get(api.routes.procurement.purchaseRequests),
  listPurchaseOrders: () => api.get(api.routes.procurement.purchaseOrders),
  listGoodsReceipts: () => api.get(api.routes.procurement.goodsReceipts),
  getStock: () => api.get(api.routes.inventory.stock),
  listMovements: () => api.get(api.routes.inventory.movements),
  getCump: () => api.get(api.routes.inventory.cump),
  listJournals: () => api.get(api.routes.finance.journals),
  listJournalEntries: () => api.get(api.routes.finance.entries),
  listAuditEvents: () => api.get(api.routes.audit.events),
};
