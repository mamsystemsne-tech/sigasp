/**
 * Routes - Warehouses
 * API REST pour la gestion des dépôts
 */

const WarehouseRepository = require('./repository');
const WarehouseService = require('./service');

// Schémas de validation
const warehouseInputSchema = {
  type: "object",
  required: ["name", "location"],
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 1 },
    location: { type: "string", minLength: 1 },
    is_active: { type: "boolean" }
  }
};

const locationInputSchema = {
  type: "object",
  required: ["ref", "zone"],
  additionalProperties: false,
  properties: {
    ref: { type: "string", minLength: 1 },
    zone: { type: "string", minLength: 1 },
    capacity: { type: "integer", minimum: 0 }
  }
};

const idParamSchema = {
  type: "object",
  required: ["id"],
  additionalProperties: false,
  properties: {
    id: { type: "integer", minimum: 1 }
  }
};

async function registerWarehouseRoutes(fastify, options = {}) {
  const repository = new WarehouseRepository(fastify.db);
  const syncQueue = fastify.syncQueue || { enqueue: async () => {} };
  const warehouseService = new WarehouseService(repository, fastify.db, syncQueue);

  /**
   * GET /warehouses
   * Lister tous les dépôts (filtrés par organization)
   */
  fastify.get('/', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('warehouses:read')],
    schema: { querystring: { type: "object", additionalProperties: false } }
  }, async (request, reply) => {
    const organizationId = request.user.organizationId;
    const warehouses = await warehouseService.listWarehouses({ organization_id: organizationId });
    return warehouses;
  });

  /**
   * POST /warehouses
   * Créer un nouveau dépôt
   */
  fastify.post('/', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('warehouses:create')],
    schema: { body: warehouseInputSchema }
  }, async (request, reply) => {
    const organizationId = request.user.organizationId;
    const warehouse = await fastify.withTenantContext(request.user, (trx) =>
      warehouseService.createWarehouse({ ...request.body, organization_id: organizationId }, request.user.id)
    );
    reply.code(201);
    return warehouse;
  });

  /**
   * GET /warehouses/:id
   * Récupérer un dépôt avec ses emplacements
   */
  fastify.get('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('warehouses:read')],
    schema: { params: idParamSchema }
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    const warehouse = await repository.findById(id, organizationId);
    if (!warehouse) {
      throw { statusCode: 404, message: 'Warehouse not found' };
    }
    return warehouse;
  });

  /**
   * PUT /warehouses/:id
   * Mettre à jour un dépôt
   */
  fastify.put('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('warehouses:update')],
    schema: { params: idParamSchema, body: warehouseInputSchema }
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    return fastify.withTenantContext(request.user, (trx) =>
      warehouseService.updateWarehouse(id, request.body, request.user.id, organizationId)
    );
  });

  /**
   * DELETE /warehouses/:id
   * Supprimer un dépôt (soft delete)
   */
  fastify.delete('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('warehouses:delete')],
    schema: { params: idParamSchema }
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    await fastify.withTenantContext(request.user, (trx) =>
      warehouseService.deleteWarehouse(id, request.user.id, organizationId)
    );
    reply.code(204).send();
  });

  /**
   * POST /warehouses/:id/locations
   * Ajouter un emplacement à un dépôt
   */
  fastify.post('/:id/locations', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('warehouses:update')],
    schema: { params: idParamSchema, body: locationInputSchema }
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    const location = await fastify.withTenantContext(request.user, (trx) =>
      warehouseService.addLocation(id, request.body, request.user.id, organizationId)
    );
    reply.code(201);
    return location;
  });

  /**
   * GET /warehouses/:id/locations
   * Lister les emplacements d'un dépôt
   */
  fastify.get('/:id/locations', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('warehouses:read')],
    schema: { params: idParamSchema }
  }, async (request, reply) => {
    const { id } = request.params;
    return warehouseService.getLocations(id);
  });

  /**
   * GET /warehouses/:id/stock
   * Consulter le stock d'un dépôt
   */
  fastify.get('/:id/stock', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('warehouses:read')],
    schema: { params: idParamSchema }
  }, async (request, reply) => {
    const { id } = request.params;
    return warehouseService.getWarehouseStock(id);
  });

  /**
   * GET /warehouses/product/:productId/compare
   * Comparer le stock d'un produit entre tous les dépôts
   */
  fastify.get('/product/:productId/compare', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('warehouses:read')]
  }, async (request, reply) => {
    const { productId } = request.params;
    const organizationId = request.user.organizationId;
    return warehouseService.compareStockAcrossWarehouses(productId, organizationId);
  });
}

module.exports = registerWarehouseRoutes;
