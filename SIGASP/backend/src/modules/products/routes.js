/**
 * Routes module for products.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildProductsRepository = require("./repository");
const buildProductsService = require("./service");
const {
  emptyQuerySchema,
  idParamSchema,
  manufacturerCreateBodySchema,
  productCreateBodySchema,
  productUpdateBodySchema
} = require("../../common/httpSchemas");

async function productRoutes(fastify) {
  const repository = buildProductsRepository(fastify.db);
  const service = buildProductsService({ productsRepository: repository });

  fastify.get(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("products:read")],
      schema: { querystring: emptyQuerySchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) => service.list(request.user.organizationId, trx))
  );

  fastify.get(
    "/manufacturers",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("products:read")],
      schema: { querystring: emptyQuerySchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) => service.listManufacturers(request.user, trx))
  );

  fastify.post(
    "/manufacturers",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("products:create")],
      schema: { body: manufacturerCreateBodySchema }
    },
    async (request, reply) => {
      reply.code(201);
      return fastify.withTenantContext(request.user, (trx) =>
        service.createManufacturer(request.body, request.user, trx)
      );
    }
  );

  fastify.get(
    "/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("products:read")],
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
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("products:create")],
      schema: { body: productCreateBodySchema }
    },
    async (request, reply) => {
      reply.code(201);
      return fastify.withTenantContext(request.user, async (trx) =>
        service.create(request.body, request.user, trx)
      );
    }
  );

  fastify.patch(
    "/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("products:update")],
      schema: { params: idParamSchema, body: productUpdateBodySchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.update(Number(request.params.id), request.user.organizationId, request.body, request.user, trx)
      )
  );

  fastify.delete(
    "/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("products:delete")],
      schema: { params: idParamSchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.remove(Number(request.params.id), request.user.organizationId, trx)
      )
  );
}

module.exports = productRoutes;
