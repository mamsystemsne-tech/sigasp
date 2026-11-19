/**
 * Routes module for internal-transfers.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const InternalTransferRepository = require("./repository");
const InternalTransferService = require("./service");
const { internalTransferQuerySchema, idParamSchema } = require("../../common/httpSchemas");

async function internalTransfersRoutes(fastify, options) {
  const repository = new InternalTransferRepository(fastify.db);
  const syncQueue = fastify.syncQueue || { enqueue: async () => {} };
  const transferService = new InternalTransferService(repository, fastify.db, syncQueue);

  fastify.get("/", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("internal-transfers:read")],
    schema: { querystring: internalTransferQuerySchema }
  }, async (request, reply) => {
    const { page, limit } = request.query;
    const organizationId = request.user.organizationId;
    return transferService.listTransfers({ organization_id: organizationId, page, limit });
  });

  fastify.get("/:id", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("internal-transfers:read")],
    schema: { params: idParamSchema }
  }, async (request, reply) => {
    const { id } = request.params;
    return transferService.getTransfer(id);
  });

  fastify.post("/", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("internal-transfers:create")],
    schema: { body: {} }
  }, async (request, reply) => {
    const organizationId = request.user.organizationId;
    const transfer = await fastify.withTenantContext(request.user, (trx) =>
      transferService.createTransfer({ ...request.body, organization_id: organizationId }, request.user.id)
    );
    reply.code(201);
    return transfer;
  });

  fastify.post("/:id/execute", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("internal-transfers:execute")],
    schema: { params: idParamSchema }
  }, async (request, reply) => {
    const { id } = request.params;
    return fastify.withTenantContext(request.user, (trx) =>
      transferService.executeTransfer(id, request.user.id)
    );
  });

  fastify.post("/:id/cancel", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("internal-transfers:cancel")],
    schema: { params: idParamSchema }
  }, async (request, reply) => {
    const { id } = request.params;
    return fastify.withTenantContext(request.user, (trx) =>
      transferService.cancelTransfer(id, request.user.id)
    );
  });
}

module.exports = internalTransfersRoutes;
