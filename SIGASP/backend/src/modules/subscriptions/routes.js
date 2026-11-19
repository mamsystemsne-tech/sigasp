/**
 * Routes module for subscriptions.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildSubscriptionsRepository = require("./repository");
const buildSubscriptionsService = require("./service");
const {
  emptyQuerySchema,
  idParamSchema,
  subscriptionCreateBodySchema,
  subscriptionUpdateBodySchema
} = require("../../common/httpSchemas");

async function subscriptionsRoutes(fastify) {
  const subscriptionsRepository = buildSubscriptionsRepository(fastify.db);
  const service = buildSubscriptionsService({ subscriptionsRepository });

  fastify.get(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("subscriptions:read")],
      schema: { querystring: emptyQuerySchema }
    },
    async (request) => service.list(request.user.organizationId)
  );

  fastify.get(
    "/active",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("subscriptions:read")],
      schema: { querystring: emptyQuerySchema }
    },
    async (request) => service.getActive(request.user.organizationId)
  );

  fastify.get(
    "/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("subscriptions:read")],
      schema: { params: idParamSchema }
    },
    async (request) => service.getById(Number(request.params.id), request.user.organizationId)
  );

  fastify.post(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("subscriptions:create")],
      schema: { body: subscriptionCreateBodySchema }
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
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("subscriptions:update")],
      schema: { params: idParamSchema, body: subscriptionUpdateBodySchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.update(Number(request.params.id), request.user.organizationId, request.body, trx)
      )
  );

  fastify.delete(
    "/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("subscriptions:delete")],
      schema: { params: idParamSchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.remove(Number(request.params.id), request.user.organizationId, trx)
      )
  );
}

module.exports = subscriptionsRoutes;
