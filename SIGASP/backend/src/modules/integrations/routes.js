/**
 * Routes module for integrations.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

async function integrationsRoutes(fastify, options) {
  fastify.get("/", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("integrations:read")],
  }, async (request, reply) => {
    const { page, limit } = request.query;
    return { data: [], pagination: { page: Number(page || 1), limit: Number(limit || 10), total: 0, pages: 0 } };
  });
}

module.exports = integrationsRoutes;
