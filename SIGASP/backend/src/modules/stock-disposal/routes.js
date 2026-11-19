/**
 * Routes module for stock-disposal.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const { StockDisposalService } = require("./service");
const {
  stockDisposalQuerySchema,
  idParamSchema
} = require("../../common/httpSchemas");

async function stockDisposalRoutes(fastify, options) {
  const disposalService = new StockDisposalService(fastify.db);

  fastify.get("/", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("stock-disposal:read")],
    schema: { querystring: stockDisposalQuerySchema }
  }, async (request, reply) => {
    const { warehouse_id, reason, page, limit } = request.query;
    const organizationId = request.user.organizationId;
    return disposalService.listDisposals(organizationId, { warehouse_id, reason, page, limit });
  });

  fastify.get("/:id", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("stock-disposal:read")],
    schema: { params: idParamSchema }
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    return disposalService.getDisposalById(id, organizationId);
  });

  fastify.post("/", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("stock-disposal:create")],
    schema: { body: {} }
  }, async (request, reply) => {
    const organizationId = request.user.organizationId;
    const disposal = await fastify.withTenantContext(request.user, (trx) =>
      disposalService.createDisposal(request.body, organizationId)
    );
    reply.code(201);
    return disposal;
  });

  fastify.put("/:id", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("stock-disposal:update")],
    schema: { params: idParamSchema, body: {} }
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    return fastify.withTenantContext(request.user, (trx) =>
      disposalService.updateDisposal(id, request.body, organizationId)
    );
  });

  fastify.delete("/:id", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("stock-disposal:delete")],
    schema: { params: idParamSchema }
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    await fastify.withTenantContext(request.user, (trx) =>
      disposalService.deleteDisposal(id, organizationId)
    );
    reply.code(204).send();
  });
}

module.exports = stockDisposalRoutes;
