/**
 * Routes module for budgets.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const { BudgetService } = require("./service");
const {
  budgetQuerySchema,
  budgetBodySchema,
  budgetUpdateBodySchema,
  idParamSchema
} = require("../../common/httpSchemas");

async function budgetRoutes(fastify, options) {
  const budgetService = new BudgetService(fastify.db);

  fastify.get("/", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("budgets:read")],
    schema: { querystring: budgetQuerySchema, params: idParamSchema }
  }, async (request, reply) => {
    const { project_id, page, limit } = request.query;
    const organizationId = request.user.organizationId;
    return budgetService.listBudgets(organizationId, { project_id, page, limit });
  });

  fastify.get("/:id", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("budgets:read")],
    schema: { params: idParamSchema }
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    return budgetService.getBudgetById(id, organizationId);
  });

  fastify.post("/", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("budgets:create")],
    schema: { body: budgetBodySchema }
  }, async (request, reply) => {
    const organizationId = request.user.organizationId;
    const budget = await fastify.withTenantContext(request.user, (trx) =>
      budgetService.createBudget(request.body, organizationId)
    );
    reply.code(201);
    return budget;
  });

  fastify.put("/:id", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("budgets:update")],
    schema: { params: idParamSchema, body: budgetUpdateBodySchema }
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    return fastify.withTenantContext(request.user, (trx) =>
      budgetService.updateBudget(id, request.body, organizationId)
    );
  });

  fastify.delete("/:id", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("budgets:delete")],
    schema: { params: idParamSchema }
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    await fastify.withTenantContext(request.user, (trx) =>
      budgetService.deleteBudget(id, organizationId)
    );
    reply.code(204).send();
  });
}

module.exports = budgetRoutes;
