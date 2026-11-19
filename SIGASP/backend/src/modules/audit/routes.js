/**
 * Routes module for audit.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const {
  auditRecordBodySchema,
  auditLogsAdvancedQuerySchema
} = require("../../common/httpSchemas");

async function auditRoutes(fastify) {
  const auditRepository = require('./repository')(fastify.db);
  const buildAuditService = require('./service');
  const auditService = buildAuditService({ auditRepository, eventBus: fastify.events });

  fastify.post(
    '/record',
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission('audit:write')],
      schema: {
        description: "Enregistrer une action d'audit",
        body: auditRecordBodySchema,
        tags: ["Audit"]
      }
    },
    async (request, reply) => {
      const payload = request.body;
      return auditService.recordAction(payload);
    }
  );

  fastify.get(
    '/logs',
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission('audit:read')],
      schema: {
        description: "Lister les logs d'audit avec filtres",
        querystring: auditLogsAdvancedQuerySchema,
        tags: ["Audit"]
      }
    },
    async (request, reply) => {
      const filters = {
        user: request.query.user,
        tenant: request.query.tenant,
        module: request.query.module,
        action: request.query.action,
        startDate: request.query.startDate,
        endDate: request.query.endDate,
        limit: request.query.limit ? Number(request.query.limit) : 100,
      };
      return auditService.listLogs(filters);
    }
  );
}

module.exports = auditRoutes;
