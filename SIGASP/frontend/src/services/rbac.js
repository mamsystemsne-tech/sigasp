const readPermissions = [
  "auth:read",
  "products:read",
  "stock:read",
  "suppliers:read",
  "purchases:read",
  "purchase-requests:read",
  "quotes:read",
  "payments:read",
  "finance:read",
  "cash:read",
  "accounting:read",
  "invoicing:read",
  "crm:read",
  "sales:read",
  "donors:read",
  "programs:read",
  "pharmacy:read",
  "supply-chain:read",
  "compliance:read",
  "workflows:read",
  "analytics:read",
  "notifications:read",
  "organizations:read",
  "projects:read",
  "subscriptions:read",
  "alerts:read",
  "documents:read",
  "budgets:read",
  "warehouse-transfers:read",
  "warehouses:read",
  "stock-disposal:read",
  "internal-transfers:read",
  "audit-logs:read",
  "reports:read",
  "api-keys:read",
  "webhooks:read",
  "integrations:read",
  "search:read",
  "data-export:read"
];

export const permissions = {
  SUPER_ADMIN: ["*"],
  ORG_ADMIN: [
    "auth:*",
    "products:*",
    "stock:*",
    "suppliers:*",
    "purchases:*",
    "purchase-requests:*",
    "quotes:*",
    "payments:*",
    "finance:*",
    "cash:*",
    "accounting:*",
    "invoicing:*",
    "crm:*",
    "sales:*",
    "donors:*",
    "programs:*",
    "pharmacy:*",
    "supply-chain:*",
    "compliance:*",
    "workflows:*",
    "analytics:*",
    "notifications:*",
    "organizations:*",
    "projects:*",
    "subscriptions:read",
    "alerts:*",
    "documents:*",
    "budgets:*",
    "warehouse-transfers:*",
    "warehouses:*",
    "stock-disposal:*",
    "internal-transfers:*",
    "audit-logs:read",
    "reports:*",
    "api-keys:*",
    "webhooks:*",
    "integrations:*",
    "search:read",
    "data-export:*",
    "sync:write"
  ],
  PROCUREMENT: [
    "products:read",
    "suppliers:read",
    "suppliers:create",
    "suppliers:update",
    "purchases:read",
    "purchases:create",
    "purchases:update",
    "purchases:receive",
    "purchase-requests:read",
    "purchase-requests:create",
    "purchase-requests:update",
    "purchase-requests:approve",
    "quotes:read",
    "quotes:create",
    "quotes:update",
    "quotes:award",
    "supply-chain:read",
    "workflows:read",
    "notifications:read",
    "documents:read",
    "documents:create",
    "reports:read",
    "sync:write"
  ],
  FINANCE: [
    "payments:read",
    "payments:create",
    "payments:update",
    "finance:*",
    "cash:*",
    "accounting:*",
    "invoicing:*",
    "donors:read",
    "compliance:read",
    "workflows:read",
    "analytics:read",
    "notifications:read",
    "budgets:read",
    "budgets:create",
    "budgets:update",
    "purchases:read",
    "purchase-requests:read",
    "reports:*",
    "documents:read",
    "documents:create",
    "data-export:read",
    "sync:write"
  ],
  PHARMACY: [
    "products:read",
    "products:create",
    "products:update",
    "stock:read",
    "stock:create",
    "pharmacy:*",
    "supply-chain:read",
    "workflows:read",
    "notifications:read",
    "suppliers:read",
    "purchases:read",
    "purchase-requests:read",
    "purchase-requests:create",
    "alerts:read",
    "documents:read",
    "reports:read",
    "sync:write"
  ],
  WAREHOUSE: [
    "products:read",
    "stock:*",
    "warehouses:*",
    "warehouse-transfers:*",
    "internal-transfers:*",
    "stock-disposal:*",
    "supply-chain:*",
    "workflows:read",
    "notifications:read",
    "alerts:read",
    "documents:read",
    "reports:read",
    "sync:write"
  ],
  AUDITOR: readPermissions,
  VIEWER: readPermissions.filter(
    (permission) =>
      ![
        "auth:read",
        "audit-logs:read",
        "api-keys:read",
        "webhooks:read",
        "integrations:read",
        "data-export:read"
      ].includes(permission)
  ),
  AGENT: [
    "products:read",
    "stock:read",
    "stock:create",
    "suppliers:read",
    "purchases:read",
    "purchases:create",
    "purchase-requests:read",
    "purchase-requests:create",
    "payments:read",
    "finance:read",
    "cash:read",
    "accounting:read",
    "invoicing:read",
    "crm:read",
    "sales:read",
    "donors:read",
    "programs:read",
    "pharmacy:read",
    "supply-chain:read",
    "compliance:read",
    "workflows:read",
    "analytics:read",
    "notifications:read",
    "organizations:read",
    "projects:read",
    "subscriptions:read",
    "quotes:read",
    "quotes:create",
    "alerts:read",
    "alerts:update",
    "alerts:delete",
    "documents:read",
    "documents:create",
    "documents:update",
    "budgets:read",
    "warehouse-transfers:read",
    "warehouse-transfers:create",
    "warehouses:read",
    "stock-disposal:read",
    "stock-disposal:create",
    "internal-transfers:read",
    "internal-transfers:create",
    "audit-logs:read",
    "reports:read",
    "api-keys:read",
    "webhooks:read",
    "integrations:read",
    "search:read",
    "data-export:read",
    "sync:write"
  ]
};

export const legacyRoleMappings = {
  ADMIN: "SUPER_ADMIN",
  MANAGER: "ORG_ADMIN"
};

export const roleLabels = {
  SUPER_ADMIN: "Super administrateur",
  ORG_ADMIN: "Administrateur organisation",
  PROCUREMENT: "Achats",
  FINANCE: "Finance",
  PHARMACY: "Pharmacie",
  WAREHOUSE: "Entrepot",
  AUDITOR: "Auditeur",
  VIEWER: "Lecture seule",
  AGENT: "Agent",
  ADMIN: "Super administrateur (legacy)",
  MANAGER: "Administrateur organisation (legacy)"
};

const enterpriseAssignableRoles = [
  "ORG_ADMIN",
  "PROCUREMENT",
  "FINANCE",
  "PHARMACY",
  "WAREHOUSE",
  "AUDITOR",
  "VIEWER"
];

export function normalizeRole(role) {
  return legacyRoleMappings[role] || role;
}

export function getAssignableRoles(actorRole) {
  const role = normalizeRole(actorRole);

  if (role === "SUPER_ADMIN") {
    return ["SUPER_ADMIN", ...enterpriseAssignableRoles, "AGENT"];
  }

  if (role === "ORG_ADMIN") {
    return [...enterpriseAssignableRoles, "AGENT"];
  }

  return [];
}

export function formatRole(role) {
  return roleLabels[role] || role || "-";
}

export function getPermissionsForRole(role) {
  return permissions[normalizeRole(role)] || [];
}

export function hasPermission(role, permission, explicitPermissions = []) {
  const normalizedExplicitPermissions = explicitPermissions?.length
    ? explicitPermissions
    : getPermissionsForRole(role);

  if (
    normalizedExplicitPermissions.includes("*") ||
    normalizedExplicitPermissions.includes(permission)
  ) {
    return true;
  }

  const [resource] = permission.split(":");
  return normalizedExplicitPermissions.includes(`${resource}:*`);
}
