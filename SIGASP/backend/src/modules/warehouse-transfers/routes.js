/**
 * Routes module for warehouse-transfers.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const { WarehouseTransferService } = require("./service");
const {
  warehouseTransferQuerySchema,
  warehouseTransferBodySchema,
  idParamSchema
} = require("../../common/httpSchemas");

async function warehouseTransferRoutes(fastify, options) {
  const transferService = new WarehouseTransferService(fastify.db);

  fastify.get("/", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("warehouse-transfers:read")],
    schema: { querystring: warehouseTransferQuerySchema }
  }, async (request, reply) => {
    const { from_warehouse_id, to_warehouse_id, status, page, limit } = request.query;
    const organizationId = request.user.organizationId;
    return transferService.listTransfers(organizationId, { from_warehouse_id, to_warehouse_id, status, page, limit });
  });

  fastify.get("/:id", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("warehouse-transfers:read")],
    schema: { params: idParamSchema }
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    return transferService.getTransferById(id, organizationId);
  });

  fastify.post("/", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("warehouse-transfers:create")],
    schema: { body: warehouseTransferBodySchema }
  }, async (request, reply) => {
    const organizationId = request.user.organizationId;
    const transfer = await fastify.withTenantContext(request.user, (trx) =>
      transferService.createTransfer(request.body, organizationId)
    );
    reply.code(201);
    return transfer;
  });

  fastify.put("/:id", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("warehouse-transfers:update")],
    schema: { params: idParamSchema, body: {} }
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    return fastify.withTenantContext(request.user, (trx) =>
      transferService.updateTransfer(id, request.body, organizationId)
    );
  });

  fastify.delete("/:id", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("warehouse-transfers:delete")],
    schema: { params: idParamSchema }
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    await fastify.withTenantContext(request.user, (trx) =>
      transferService.deleteTransfer(id, organizationId)
    );
    reply.code(204).send();
  });

  fastify.post("/:id/approve", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("warehouse-transfers:approve")],
    schema: { params: idParamSchema }
  }, async (request, reply) => {
    const { id } = request.params;
    const { approved_by } = request.body;
    const organizationId = request.user.organizationId;
    return fastify.withTenantContext(request.user, (trx) =>
      transferService.approveTransfer(id, approved_by, organizationId)
    );
  });
}

module.exports = warehouseTransferRoutes;
