/**
 * Routes module for webhooks.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const {
  webhooksQuerySchema,
  idParamSchema
} = require("../../common/httpSchemas");

async function webhooksRoutes(fastify, options) {
  fastify.get("/", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("webhooks:read")],
    schema: {
      description: "Lister les webhooks",
      querystring: webhooksQuerySchema,
      tags: ["Webhooks"]
    }
  }, async (request, reply) => {
    const { page, limit } = request.query;
    return { data: [], pagination: { page: Number(page || 1), limit: Number(limit || 10), total: 0, pages: 0 } };
  });

  fastify.get("/:id", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("webhooks:read")],
    schema: {
      description: "Obtenir un webhook par ID",
      params: idParamSchema,
      tags: ["Webhooks"]
    }
  }, async (request) => {
    return { id: Number(request.params.id), url: "", events: [] };
  });
}

module.exports = webhooksRoutes;
