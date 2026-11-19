/**
 * Routes module for quote-analysis.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildQuoteAnalysisService = require('./service');

async function quoteAnalysisRoutes(fastify) {
  const service = buildQuoteAnalysisService({ db: fastify.db });

  fastify.get(
    '/',
    { preHandler: [fastify.authenticate, fastify.auth.requirePermission('quotes:read')] },
    async (request) => {
      const filters = {
        purchase_request_id: request.query.purchase_request_id,
        supplier_id: request.query.supplier_id,
        status: request.query.status,
        search: request.query.search,
        page: request.query.page,
        limit: request.query.limit,
        sortBy: request.query.sortBy,
        sortOrder: request.query.sortOrder
      };

      return service.getQuotes(filters, Number(request.user.sub), request.user.role, request.user.organizationId);
    }
  );

  fastify.get(
    '/:id',
    { preHandler: [fastify.authenticate, fastify.auth.requirePermission('quotes:read')] },
    async (request, reply) => {
      const quote = await service.getQuoteById(Number(request.params.id), request.user.organizationId);
      if (!quote) {
        return reply.code(404).send({ error: 'Offre introuvable' });
      }
      return quote;
    }
  );

  fastify.post(
    '/',
    { preHandler: [fastify.authenticate, fastify.auth.requirePermission('quotes:create')] },
    async (request, reply) => {
      const quote = await service.createQuote(request.body, Number(request.user.sub), request.user.organizationId);
      reply.code(201);
      return quote;
    }
  );

  fastify.patch(
    '/:id',
    { preHandler: [fastify.authenticate, fastify.auth.requirePermission('quotes:update')] },
    async (request) => service.updateQuote(Number(request.params.id), request.body, Number(request.user.sub), request.user.role, request.user.organizationId)
  );

  fastify.post(
    '/:id/award',
    { preHandler: [fastify.authenticate, fastify.auth.requirePermission('quotes:award')] },
    async (request) => service.awardQuote(Number(request.params.id), Number(request.user.sub), request.user.organizationId)
  );

  fastify.delete(
    '/:id',
    { preHandler: [fastify.authenticate, fastify.auth.requirePermission('quotes:delete')] },
    async (request) => service.deleteQuote(Number(request.params.id), request.user.organizationId)
  );
}

module.exports = quoteAnalysisRoutes;
