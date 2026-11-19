/**
 * Routes module for reports.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildReportsRepository = require("./repository");
const buildReportsService = require("./service");
const { reportQuerySchema, reportsTypeParamSchema } = require("../../common/httpSchemas");

async function reportsRoutes(fastify, options) {
  const reportsRepository = buildReportsRepository(fastify.db);
  const service = buildReportsService({ reportsRepository });

  fastify.get("/", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("reports:read")],
    schema: { querystring: reportQuerySchema }
  }, async (request, reply) => {
    const { page, limit, type } = request.query;

    if (type) {
      // Générer un rapport spécifique
      const filters = {
        warehouseId: request.query.warehouseId,
        productId: request.query.productId,
        supplierId: request.query.supplierId,
        projectId: request.query.projectId,
        status: request.query.status,
        startDate: request.query.startDate,
        endDate: request.query.endDate,
        method: request.query.method,
        minRating: request.query.minRating
      };

      const report = await service.generateReport(request.user.organizationId, type, filters);
      return report;
    } else {
      // Liste des rapports disponibles
      return service.listReports(request.user.organizationId);
    }
  });

  fastify.get("/:type", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("reports:read")],
    schema: { params: reportsTypeParamSchema, querystring: reportQuerySchema }
  }, async (request, reply) => {
    const { type } = request.params;
    const filters = request.query;

    const report = await service.generateReport(request.user.organizationId, type, filters);
    return report;
  });
}

module.exports = reportsRoutes;
