/**
 * Routes module for receivings.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildReceivingsRepository = require("./repository");
const buildReceivingsService = require("./service");
const { emptyQuerySchema, idParamSchema } = require("../../common/httpSchemas");

async function receivingsRoutes(fastify) {
  const service = buildReceivingsService({
    receivingsRepository: buildReceivingsRepository(fastify.db)
  });

  fastify.get(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("purchases:read")],
      schema: { querystring: emptyQuerySchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.listPending(request.user.organizationId, trx)
      )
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
}

module.exports = receivingsRoutes;
