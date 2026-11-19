/**
 * Routes module for alerts.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildAlertsRepository = require("./repository");
const buildAlertsService = require("./service");
const {
  alertCreateBodySchema,
  alertQuerySchema,
  alertUpdateBodySchema,
  emptyQuerySchema,
  idParamSchema
} = require("../../common/httpSchemas");

async function alertsRoutes(fastify) {
  const alertsRepository = buildAlertsRepository(fastify.db);
  const service = buildAlertsService({ alertsRepository });

  fastify.get(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("alerts:read")],
      schema: { querystring: alertQuerySchema }
    },
    async (request) => {
      const filters = {
        status: request.query.status,
        type: request.query.type,
        priority: request.query.priority
      };
      return service.list(request.user.organizationId, filters);
    }
  );

  fastify.get(
    "/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("alerts:read")],
      schema: { params: idParamSchema }
    },
    async (request) => service.getById(Number(request.params.id), request.user.organizationId)
  );

  fastify.post(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("alerts:create")],
      schema: { body: alertCreateBodySchema }
    },
    async (request, reply) => {
      reply.code(201);
      return fastify.withTenantContext(request.user, async (trx) =>
        service.create(request.body, request.user.organizationId, trx)
      );
    }
  );

  fastify.patch(
    "/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("alerts:update")],
      schema: { params: idParamSchema, body: alertUpdateBodySchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.update(Number(request.params.id), request.user.organizationId, request.body, trx)
      )
  );

  fastify.post(
    "/:id/acknowledge",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("alerts:update")],
      schema: { params: idParamSchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.acknowledge(Number(request.params.id), request.user.organizationId, request.user.sub, trx)
      )
  );

  fastify.delete(
    "/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("alerts:delete")],
      schema: { params: idParamSchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.remove(Number(request.params.id), request.user.organizationId, trx)
      )
  );
  // Endpoint pour les alertes intelligentes (ruptures, budgets, retards)
  fastify.get(
    "/smart/active",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("alerts:read")],
      schema: { querystring: emptyQuerySchema }
    },
    async (request) => {
      return service.list(request.user.organizationId, {
        status: 'ACTIVE',
        types: ['STOCK_LOW', 'BUDGET_EXCEEDED', 'PURCHASE_DELAY']
      });
    }
  );

  // Endpoint pour régénérer les alertes intelligentes
  fastify.post(
    "/smart/refresh",
    { preHandler: [fastify.authenticate, fastify.auth.requirePermission("alerts:create")] },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.generateSmartAlerts(request.user.organizationId, fastify, trx)
      )
  );
}

module.exports = alertsRoutes;
