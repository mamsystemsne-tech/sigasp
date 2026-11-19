/**
 * Module utilitaire partagé : rbac.js.
 *
 * Définit les rôles, les permissions et la logique de contrôle d'accès
 * utilisée par le plugin d'authentification et les gardes de route.
 */

const { createError } = require("./errors");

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
  "organizations:read",
  "projects:read",
  "program_activities:read",
  "programs:read",
  "donors:read",
  "grants:read",
  "sales:read",
  "cash:read",
  "invoicing:read",
  "accounting:read",
  "rules:read",
  "inventory:read",
  "pharmacy:read",
  "procurement:read",
  "compliance:read",
  "analytics:read",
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

// Permissions applicatives par rôle métier.
const permissions = {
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
    "organizations:*",
    "projects:*",
    "programs:*",
    "program_activities:*",
    "grants:*",
    "donors:*",
    "sales:*",
    "cash:*",
    "invoicing:*",
    "accounting:*",
    "rules:*",
    "inventory:*",
    "pharmacy:*",
    "procurement:*",
    "compliance:*",
    "analytics:*",
    "subscriptions:read",
    "alerts:*",
    "documents:*",
    "budgets:*",
    "warehouse-transfers:*",
    "warehouses:*",
    "stock-disposal:*",
    "internal-transfers:*",
    "audit-logs:read",
    "audit:read",
    "audit:write",
    "reports:*",
    "api-keys:*",
    "webhooks:*",
    "integrations:*",
    "search:read",
    "data-export:*",
    "sync:write",
    "workflow:*"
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
    "procurement:*",
    "sales:read",
    "inventory:read",
    "documents:read",
    "documents:create",
    "reports:read",
    "sync:write",
    "workflow:read",
    "workflow:create",
    "workflow:update"
  ],
  FINANCE: [
    "payments:read",
    "payments:create",
    "payments:update",
    "finance:*",
    "budgets:read",
    "budgets:create",
    "budgets:update",
    "purchases:read",
    "purchase-requests:read",
    "reports:*",
    "accounting:*",
    "invoicing:*",
    "cash:*",
    "analytics:read",
    "documents:read",
    "documents:create",
    "data-export:read",
    "sync:write"
  ],
  PHARMACY: [
    "products:read",
    "products:create",
    "products:update",
    "pharmacy:*",
    "inventory:read",
    "stock:read",
    "stock:create",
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
    "inventory:*",
    "sales:read",
    "stock-disposal:*",
    "alerts:read",
    "documents:read",
    "reports:read",
    "sync:write"
  ],
  AUDITOR: readPermissions,
  VIEWER: readPermissions.filter((permission) => ![
    "auth:read",
    "audit-logs:read",
    "api-keys:read",
    "webhooks:read",
    "integrations:read",
    "data-export:read"
  ].includes(permission)),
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
  ],
  PROGRAM_MANAGER: [
    "programs:*",
    "program_activities:*",
    "grants:*",
    "analytics:read",
    "compliance:read",
    "donors:read",
    "donors:create",
    "donors:update",
    "donors:delete",
    "budgets:read",
    "documents:read",
    "reports:read",
    "workflow:read",
    "workflow:create",
    "workflow:update",
    "sync:write"
  ]
};

const legacyRoleMappings = {
  ADMIN: "SUPER_ADMIN",
  MANAGER: "ORG_ADMIN"
};

function normalizeRole(role) {
  return legacyRoleMappings[role] || role;
}

function getPermissionsForRole(role) {
  return permissions[normalizeRole(role)] || [];
}

function hasPermission(role, permission, explicitPermissions = []) {
  const rolePermissions = explicitPermissions.length ? explicitPermissions : getPermissionsForRole(role);

  if (rolePermissions.includes("*") || rolePermissions.includes(permission)) {
    return true;
  }

  const [resource] = permission.split(":");
  return rolePermissions.includes(`${resource}:*`);
}

function requirePermission(permission) {
  return async function permissionGuard(request) {
    if (!request.user) {
      throw createError("Authentification requise", 401);
    }

    if (!hasPermission(request.user.role, permission, request.user.permissions || [])) {
      throw createError("Accès refusé", 403, {
        requiredPermission: permission,
        role: request.user.role
      });
    }
  };
}

module.exports = {
  getPermissionsForRole,
  hasPermission,
  legacyRoleMappings,
  normalizeRole,
  permissions,
  requirePermission
};
