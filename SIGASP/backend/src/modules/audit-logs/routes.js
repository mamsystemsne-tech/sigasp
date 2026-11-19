/**
 * Routes module for audit-logs.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildAuditLogsRepository = require("./repository");
const buildAuditLogsService = require("./service");

async function auditLogsRoutes(fastify, options) {
  const auditLogsRepository = buildAuditLogsRepository(fastify.db);
  const service = buildAuditLogsService({ auditLogsRepository });

  fastify.get(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("audit-logs:read")],
    },
    async (request, reply) => {
      const filters = {
        action: request.query.action,
        entity_type: request.query.entity_type,
        user_id: request.query.user_id ? Number(request.query.user_id) : undefined,
        startDate: request.query.startDate,
        endDate: request.query.endDate,
        page: request.query.page,
        limit: request.query.limit
      };

      return service.list(request.user.organizationId, filters);
    }
  );
}

module.exports = auditLogsRoutes;
