/**
 * Routes module for payments.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildPaymentsRepository = require("./repository");
const buildPaymentsService = require("./service");
const buildPurchasesRepository = require("../purchases/repository");
const {
  emptyQuerySchema,
  idParamSchema,
  paymentCreateBodySchema,
  paymentUpdateBodySchema
} = require("../../common/httpSchemas");

async function paymentRoutes(fastify) {
  const service = buildPaymentsService({
    paymentsRepository: buildPaymentsRepository(fastify.db),
    purchasesRepository: buildPurchasesRepository(fastify.db)
  });

  fastify.get(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("payments:read")],
      schema: { querystring: emptyQuerySchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) => service.list(request.user.organizationId, trx))
  );

  fastify.get(
    "/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("payments:read")],
      schema: { params: idParamSchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.getById(Number(request.params.id), request.user.organizationId, trx)
      )
  );

  fastify.post(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("payments:create")],
      schema: { body: paymentCreateBodySchema }
    },
    async (request, reply) => {
      reply.code(201);
      return fastify.withTenantContext(request.user, async (trx) =>
        service.create(request.body, Number(request.user.sub), request.user, trx)
      );
    }
  );

  fastify.patch(
    "/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("payments:update")],
      schema: { params: idParamSchema, body: paymentUpdateBodySchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.update(Number(request.params.id), request.user.organizationId, request.body, trx)
      )
  );

  fastify.delete(
    "/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("payments:delete")],
      schema: { params: idParamSchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.remove(Number(request.params.id), request.user.organizationId, trx)
      )
  );
}

module.exports = paymentRoutes;
