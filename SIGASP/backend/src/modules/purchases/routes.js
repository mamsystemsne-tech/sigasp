/**
 * Routes module for purchases.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildProductsRepository = require("../products/repository");
const buildStockRepository = require("../stock/repository");
const buildSuppliersRepository = require("../suppliers/repository");
const buildPurchasesRepository = require("./repository");
const buildPurchasesService = require("./service");
const {
  emptyQuerySchema,
  idParamSchema,
  purchaseCreateBodySchema,
  purchaseReceiveBodySchema,
  purchaseUpdateBodySchema
} = require("../../common/httpSchemas");

async function purchaseRoutes(fastify) {
  const service = buildPurchasesService({
    purchasesRepository: buildPurchasesRepository(fastify.db),
    suppliersRepository: buildSuppliersRepository(fastify.db),
    productsRepository: buildProductsRepository(fastify.db),
    stockRepository: buildStockRepository(fastify.db)
  });

  fastify.get(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("purchases:read")],
      schema: { querystring: emptyQuerySchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) => service.list(request.user.organizationId, trx))
  );

  fastify.get(
    "/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("purchases:read")],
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
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("purchases:create")],
      schema: { body: purchaseCreateBodySchema }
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
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("purchases:update")],
      schema: { params: idParamSchema, body: purchaseUpdateBodySchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.update(Number(request.params.id), request.user, request.body, trx)
      )
  );

  fastify.post(
    "/:id/receive",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("purchases:receive")],
      schema: { params: idParamSchema, body: purchaseReceiveBodySchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.receive(
          Number(request.params.id),
          request.body,
          Number(request.user.sub),
          request.user,
          trx
        )
      )
  );

  fastify.delete(
    "/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("purchases:delete")],
      schema: { params: idParamSchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.remove(Number(request.params.id), request.user.organizationId, trx)
      )
  );
}

module.exports = purchaseRoutes;
