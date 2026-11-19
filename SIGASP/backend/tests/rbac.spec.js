const fs = require("fs");
const path = require("path");
const { roleSchema } = require("../src/common/schemas");
const { getPermissionsForRole, hasPermission, normalizeRole, permissions } = require("../src/common/rbac");

describe("rbac", () => {
  it("grants wildcard permissions to admins", () => {
    expect(hasPermission("ADMIN", "payments:delete")).toBe(true);
    expect(hasPermission("AGENT", "payments:create")).toBe(false);
  });

  it("maps legacy ADMIN and MANAGER roles to enterprise roles", () => {
    expect(normalizeRole("ADMIN")).toBe("SUPER_ADMIN");
    expect(normalizeRole("MANAGER")).toBe("ORG_ADMIN");
    expect(getPermissionsForRole("ADMIN")).toEqual(getPermissionsForRole("SUPER_ADMIN"));
    expect(getPermissionsForRole("MANAGER")).toEqual(getPermissionsForRole("ORG_ADMIN"));
  });

  it("recognizes enterprise roles in the backend role schema", () => {
    expect(roleSchema.parse("SUPER_ADMIN")).toBe("SUPER_ADMIN");
    expect(roleSchema.parse("ORG_ADMIN")).toBe("ORG_ADMIN");
    expect(roleSchema.parse("PROCUREMENT")).toBe("PROCUREMENT");
    expect(roleSchema.parse("FINANCE")).toBe("FINANCE");
    expect(roleSchema.parse("PHARMACY")).toBe("PHARMACY");
    expect(roleSchema.parse("WAREHOUSE")).toBe("WAREHOUSE");
    expect(roleSchema.parse("AUDITOR")).toBe("AUDITOR");
    expect(roleSchema.parse("VIEWER")).toBe("VIEWER");
  });

  it("keeps auditors read-only", () => {
    const auditorPermissions = getPermissionsForRole("AUDITOR");

    expect(auditorPermissions.length).toBeGreaterThan(0);
    expect(auditorPermissions.every((permission) => permission.endsWith(":read"))).toBe(true);
    expect(hasPermission("AUDITOR", "payments:read")).toBe(true);
    expect(hasPermission("AUDITOR", "payments:create")).toBe(false);
    expect(hasPermission("AUDITOR", "products:update")).toBe(false);
    expect(hasPermission("AUDITOR", "data-export:write")).toBe(false);
    expect(hasPermission("AUDITOR", "sync:write")).toBe(false);
  });

  it("limits enterprise roles to their business domains", () => {
    expect(hasPermission("FINANCE", "payments:create")).toBe(true);
    expect(hasPermission("FINANCE", "stock:create")).toBe(false);
    expect(hasPermission("PROCUREMENT", "purchases:create")).toBe(true);
    expect(hasPermission("PROCUREMENT", "payments:create")).toBe(false);
    expect(hasPermission("WAREHOUSE", "stock:create")).toBe(true);
    expect(hasPermission("WAREHOUSE", "payments:create")).toBe(false);
  });

  it("supports project permissions for managers and administrators", () => {
    expect(hasPermission("MANAGER", "projects:create")).toBe(true);
    expect(hasPermission("MANAGER", "projects:update")).toBe(true);
    expect(hasPermission("MANAGER", "projects:delete")).toBe(true);
    expect(hasPermission("FINANCE", "projects:create")).toBe(false);
    expect(hasPermission("VIEWER", "projects:read")).toBe(true);
    expect(hasPermission("VIEWER", "projects:create")).toBe(false);
  });

  it("covers every route permission with at least one configured role", () => {
    const routePermissions = new Set();
    const permissionMatcher = /requirePermission\((?:"([^"]*)"|'([^']*)')\)/g;

    const collectPermissions = (directory) => {
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const fullPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
          collectPermissions(fullPath);
          continue;
        }
        if (!fullPath.endsWith('.js')) {
          continue;
        }
        const source = fs.readFileSync(fullPath, 'utf8');
        let match;
        while ((match = permissionMatcher.exec(source)) !== null) {
          routePermissions.add(match[1] || match[2]);
        }
      }
    };

    collectPermissions(path.join(__dirname, '..', 'src'));

    const roleNames = Object.keys(permissions);
    const isCovered = (permission) => {
      return roleNames.some((role) => hasPermission(role, permission, permissions[role]));
    };

    expect(routePermissions.size).toBeGreaterThan(0);
    for (const permission of routePermissions) {
      expect(isCovered(permission)).toBe(true);
    }
  });

  it("does not rely on legacy role-only auth guards", () => {
    const sourceFiles = [];
    const scanDirectory = (directory) => {
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const fullPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
          scanDirectory(fullPath);
          continue;
        }
        if (fullPath.endsWith('.js')) {
          sourceFiles.push(fullPath);
        }
      }
    };
    scanDirectory(path.join(__dirname, '..', 'src'));

    for (const file of sourceFiles) {
      const text = fs.readFileSync(file, 'utf8');
      expect(text.includes('requireManagerOrAdmin')).toBe(false);
      expect(text.includes('requireAdmin')).toBe(false);
    }
  });

  it("does not expose business routes guarded only by authentication", () => {
    const sourceFiles = [];
    const scanDirectory = (directory) => {
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const fullPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
          scanDirectory(fullPath);
          continue;
        }
        if (fullPath.endsWith('.js')) {
          sourceFiles.push(fullPath);
        }
      }
    };
    scanDirectory(path.join(__dirname, '..', 'src', 'modules'));

    const authSelfServiceFile = path.join(__dirname, '..', 'src', 'modules', 'auth', 'routes.js');

    for (const file of sourceFiles) {
      if (file === authSelfServiceFile) {
        continue;
      }

      const text = fs.readFileSync(file, 'utf8');
      expect(text).not.toMatch(/preHandler:\s*fastify\.authenticate/);
    }
  });
});
