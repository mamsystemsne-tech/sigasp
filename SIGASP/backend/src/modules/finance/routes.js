/**
 * Routes module for finance.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildFinanceRepository = require("./repository");
const buildFinanceService = require("./service");

async function financeRoutes(fastify) {
  const service = buildFinanceService({
    financeRepository: buildFinanceRepository(fastify.db)
  });

  // SDL endpoint: return finance module info
  fastify.get(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("finance:read")]
    },
    async (request) => {
      const organizationId = request.user.organizationId;
      try {
        // Return simple finance module structure
        return {
          module: "Finance",
          resources: [
            { name: "budgets", description: "Suivi budgétaire" },
            { name: "expenses", description: "Dépenses enregistrées" },
            { name: "forecasts", description: "Projections financières" }
          ],
          timestamp: new Date().toISOString()
        };
      } catch (error) {
        return {
          status: "error",
          message: error.message,
          data: []
        };
      }
    }
  );

  fastify.get(
    "/summary",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("finance:read")]
    },
    async (request) => service.getSummary(request.user.organizationId, request.query)
  );

  fastify.get(
    "/metrics",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("finance:read")]
    },
    async (request) => service.getMetrics(request.user.organizationId, request.query)
  );

  fastify.get(
    "/cash-flow",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("finance:read")]
    },
    async (request) => service.getCashFlowProjection(request.user.organizationId, request.query)
  );

  fastify.get(
    "/alerts",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("finance:read")]
    },
    async (request) => service.getAlerts(request.user.organizationId)
  );
}

module.exports = financeRoutes;
