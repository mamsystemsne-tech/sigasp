/**
 * Routes module for sync.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildPaymentsRepository = require("../payments/repository");
const buildPaymentsService = require("../payments/service");
const buildProductsRepository = require("../products/repository");
const buildProductsService = require("../products/service");
const buildPurchasesRepository = require("../purchases/repository");
const buildPurchasesService = require("../purchases/service");
const buildStockRepository = require("../stock/repository");
const buildStockService = require("../stock/service");
const buildSuppliersRepository = require("../suppliers/repository");
const buildSuppliersService = require("../suppliers/service");
const buildSyncRepository = require("./repository");
const buildSyncService = require("./service");
const { syncBatchBodySchema } = require("../../common/httpSchemas");

async function syncRoutes(fastify) {
  const productsRepository = buildProductsRepository(fastify.db);
  const suppliersRepository = buildSuppliersRepository(fastify.db);
  const stockRepository = buildStockRepository(fastify.db);
  const purchasesRepository = buildPurchasesRepository(fastify.db);
  const paymentsRepository = buildPaymentsRepository(fastify.db);

  const syncService = buildSyncService({
    syncRepository: buildSyncRepository(fastify.db),
    productsService: buildProductsService({ productsRepository }),
    suppliersService: buildSuppliersService({ suppliersRepository }),
    stockService: buildStockService({ stockRepository, productsRepository }),
    purchasesService: buildPurchasesService({
      purchasesRepository,
      suppliersRepository,
      productsRepository,
      stockRepository
    }),
    paymentsService: buildPaymentsService({
      paymentsRepository,
      purchasesRepository
    })
  });

  fastify.post(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("sync:write")],
      schema: { body: syncBatchBodySchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        syncService.processBatch(request.body, request.user, trx)
      )
  );

  fastify.post(
    "/devices",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("sync:write")]
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        syncService.registerDevice(
          {
            id: request.body.id,
            tenantId: request.user.tenant_id || request.user.tenantId,
            organizationId: request.user.organizationId,
            platform: request.body.platform,
            appVersion: request.body.appVersion,
            lastSeenAt: request.body.lastSeenAt,
            lastSyncAt: request.body.lastSyncAt
          },
          trx
        )
      )
  );

  fastify.get(
    "/conflicts",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("sync:read")]
    },
    async (request) => {
      const filters = {
        status: request.query.status,
        operationId: request.query.operationId,
        tableName: request.query.tableName
      };
      return syncService.listConflicts(request.user.organizationId, filters, request.db);
    }
  );

  fastify.get(
    "/history",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("sync:read")]
    },
    async (request) => {
      const filters = {
        tableName: request.query.tableName,
        operation: request.query.operation,
        applied: request.query.applied !== undefined ? request.query.applied === 'true' : undefined,
        limit: request.query.limit ? Number(request.query.limit) : 100
      };
      return syncService.listHistory(filters, request.db);
    }
  );
}

module.exports = syncRoutes;
