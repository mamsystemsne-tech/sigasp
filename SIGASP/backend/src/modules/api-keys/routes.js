/**
 * Routes module for api-keys.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const {
  apiKeysQuerySchema,
  apiKeyCreateBodySchema,
  apiKeyUpdateBodySchema,
  idParamSchema
} = require("../../common/httpSchemas");

async function apiKeysRoutes(fastify, options) {
  fastify.get("/", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("api-keys:read")],
    schema: {
      description: "Lister les clés API",
      querystring: apiKeysQuerySchema,
      tags: ["API Keys"]
    }
  }, async (request, reply) => {
    const { page, limit } = request.query;
    return { data: [], pagination: { page: Number(page || 1), limit: Number(limit || 10), total: 0, pages: 0 } };
  });

  fastify.post("/", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("api-keys:create")],
    schema: {
      description: "Créer une clé API",
      body: apiKeyCreateBodySchema,
      tags: ["API Keys"]
    }
  }, async (request, reply) => {
    reply.code(201);
    return { id: 1, name: request.body.name, key: "sk_live_..." };
  });

  fastify.get("/:id", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("api-keys:read")],
    schema: {
      description: "Obtenir une clé API par ID",
      params: idParamSchema,
      tags: ["API Keys"]
    }
  }, async (request) => {
    return { id: Number(request.params.id), name: "API Key", key: "sk_live_..." };
  });

  fastify.patch("/:id", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("api-keys:update")],
    schema: {
      description: "Mettre à jour une clé API",
      params: idParamSchema,
      body: apiKeyUpdateBodySchema,
      tags: ["API Keys"]
    }
  }, async (request) => {
    return { id: Number(request.params.id), ...request.body };
  });

  fastify.delete("/:id", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("api-keys:delete")],
    schema: {
      description: "Supprimer une clé API",
      params: idParamSchema,
      tags: ["API Keys"]
    }
  }, async (request, reply) => {
    reply.code(204);
    return null;
  });
}

module.exports = apiKeysRoutes;
