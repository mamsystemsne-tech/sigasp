/**
 * Plugin d'audit.
 *
 * Initialise le middleware d'audit pour l'API Fastify. Ce plugin capture
 * les actions métier CREATE/UPDATE/DELETE et enregistre des événements
 * dans la table `audit_logs`, tout en restant tolérant aux échecs.
 */

const fp = require("fastify-plugin");

function normalizeEntityType(rawUrl) {
  if (!rawUrl) return null;
  const path = rawUrl.split("?")[0];
  const segments = path.split("/").filter(Boolean);
  if (segments.length === 0) {
    return null;
  }

  if (segments[0] === "api") {
    return segments[1] || null;
  }

  return segments[0] || null;
}

function mapAction(method, routerPath) {
  if (routerPath?.includes("/login") && method === "POST") {
    return "LOGIN";
  }

  if (routerPath?.includes("/logout")) {
    return "LOGOUT";
  }

  if (method === "POST") return "CREATE";
  if (method === "PATCH" || method === "PUT") return "UPDATE";
  if (method === "DELETE") return "DELETE";

  return null;
}

async function auditPlugin(fastify) {
  // cache pour éviter de vérifier le schéma à chaque requête
  let auditColumns = null;

  /**
   * Vérifie la présence des colonnes d'audit attendues dans la table.
   *
   * Retourne un cache indiquant si les colonnes `created_at` et `timestamp`
   * existent, afin d'aligner le payload d'audit sur le schéma de la base.
   */
  async function ensureAuditColumns() {
    if (auditColumns !== null) return auditColumns;
    try {
      const hasCreatedAt = await fastify.db.schema.hasColumn('audit_logs', 'created_at');
      const hasTimestamp = await fastify.db.schema.hasColumn('audit_logs', 'timestamp');
      auditColumns = { hasCreatedAt, hasTimestamp };
      return auditColumns;
    } catch (err) {
      auditColumns = { hasCreatedAt: false, hasTimestamp: false };
      return auditColumns;
    }
  }

  // Expose des helpers audit sur l'instance Fastify.
  // Expose des utilitaires d'audit disponibles depuis les handlers.
  fastify.decorate("audit", {
    /**
     * Enregistre une action d'audit dans la base de données.
     *
     * Cette méthode est conçue pour être appelée depuis des hooks ou des
     * contrôleurs après une opération métier réussie.
     */
    async logAction(request, actionType, extra = {}) {
      try {
        const entityType = normalizeEntityType(request.raw.url);
        const entityId = request.params?.id ? Number(request.params.id) : undefined;
        const organizationId =
          extra.organizationId ??
          request.user?.organizationId ??
          request.user?.organization_id ??
          null;
        const tenantId = extra.tenantId ?? request.user?.tenantId ?? request.user?.tenant_id ?? null;
        const userId = extra.userId ?? (request.user?.sub ? Number(request.user.sub) : null);
        const moduleName = extra.module || extra.entityType || entityType || "unknown";
        const requestData =
          request.method === "POST" || request.method === "PATCH" || request.method === "PUT"
            ? request.body
            : null;

        const cols = await ensureAuditColumns();
        const now = new Date().toISOString();
        const auditRow = {
          organization_id: organizationId,
          tenant_id: tenantId,
          user_id: userId,
          action: actionType,
          module: moduleName,
          entity_type: extra.entityType || moduleName,
          entity_id: extra.entityId !== undefined ? extra.entityId : entityId || null,
          changes: extra.changes || extra.newData || requestData,
          old_data: extra.oldData || null,
          new_data: extra.newData || extra.changes || requestData,
          ip_address: request.ip || request.headers["x-forwarded-for"] || null,
          device: extra.device || request.headers["user-agent"] || null,
          user_agent: request.headers["user-agent"] || null
        };

        if (cols.hasTimestamp) {
          auditRow.timestamp = now;
        }
        if (cols.hasCreatedAt) {
          auditRow.created_at = now;
        }

        if (tenantId && typeof fastify.withTenantContext === "function") {
          await fastify.withTenantContext({ tenantId, tenant_id: tenantId, organizationId, organization_id: organizationId }, (trx) =>
            trx("audit_logs").insert(auditRow)
          );
          return;
        }

        await fastify.db("audit_logs").insert(auditRow);
      } catch (error) {
        request.log.warn({ err: error }, "Impossible d'enregistrer le journal d'audit");
      }
    }
  });

  fastify.addHook("onSend", async (request, reply, payload) => {
    const path = request.raw.url?.split("?")[0] || "";
    if (!path.startsWith("/api/")) {
      return payload;
    }

    if (path.startsWith("/api/audit-logs")) {
      return payload;
    }

    if (path.includes("/auth/")) {
      return payload;
    }

    if (reply.statusCode >= 400) {
      return payload;
    }

    const action = mapAction(request.method, request.routerPath || path);
    if (!action) {
      return payload;
    }

    let responseBody = null;
    if (typeof payload === "string") {
      try {
        responseBody = JSON.parse(payload);
      } catch (error) {
        responseBody = null;
      }
    } else if (Buffer.isBuffer(payload)) {
      try {
        responseBody = JSON.parse(payload.toString("utf8"));
      } catch (error) {
        responseBody = null;
      }
    } else if (typeof payload === "object" && payload !== null) {
      responseBody = payload;
    }

    const extra = {};
    if (responseBody && responseBody.id !== undefined) {
      extra.entityId = Number(responseBody.id);
    }

    if (["POST", "PATCH", "PUT"].includes(request.method)) {
      extra.newData = responseBody || request.body;
    }

    await fastify.audit.logAction(request, action, extra);
    return payload;
  });
}

module.exports = fp(auditPlugin, {
  name: "audit-plugin"
});
