/**
 * Routes module for stock.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildProductsRepository = require("../products/repository");
const buildStockRepository = require("./repository");
const buildStockService = require("./service");
const {
  emptyQuerySchema,
  idParamSchema,
  productIdParamSchema,
  stockEntryBodySchema
} = require("../../common/httpSchemas");

async function stockRoutes(fastify) {
  const stockRepository = buildStockRepository(fastify.db);
  const productsRepository = buildProductsRepository(fastify.db);
  const service = buildStockService({
    stockRepository,
    productsRepository
  });

  fastify.get(
    "/entries",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("stock:read")],
      schema: { querystring: emptyQuerySchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) => service.list(request.user.organizationId, trx))
  );

  fastify.get(
    "/entries/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("stock:read")],
      schema: { params: idParamSchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.getById(Number(request.params.id), request.user.organizationId, trx)
      )
  );

  fastify.get(
    "/products/:productId/summary",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("stock:read")],
      schema: { params: productIdParamSchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.stockSummary(Number(request.params.productId), request.user.organizationId, trx)
      )
  );

  fastify.post(
    "/entries",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("stock:create")],
      schema: { body: stockEntryBodySchema }
    },
    async (request, reply) => {
      reply.code(201);
      return fastify.withTenantContext(request.user, async (trx) =>
        service.create(request.body, Number(request.user.sub), request.user, trx)
      );
    }
  );
}

module.exports = stockRoutes;
