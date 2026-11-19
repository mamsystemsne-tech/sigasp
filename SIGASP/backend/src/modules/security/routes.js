/**
 * Routes module for security.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const {
  roleIdParamSchema,
  userIdParamSchema,
  permissionIdParamSchema,
  roleCreateBodySchema,
  roleUpdateBodySchema,
  permissionCreateBodySchema,
  userRoleAssignSchema,
  emptyQuerySchema
} = require("../../common/httpSchemas");

async function securityRoutes(fastify) {
  const repo = require('./repository')(fastify.db);
  const service = require('./service')({ securityRepository: repo });

  fastify.get('/roles', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("security:read")],
    schema: {
      description: "Lister les rôles",
      querystring: emptyQuerySchema,
      tags: ["Security"]
    }
  }, async (req) => service.listRoles());

  fastify.post('/roles', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("security:create")],
    schema: {
      description: "Créer un rôle",
      body: roleCreateBodySchema,
      tags: ["Security"]
    }
  }, async (req) => service.createRole(req.body));

  fastify.get('/permissions', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("security:read")],
    schema: {
      description: "Lister les permissions",
      querystring: emptyQuerySchema,
      tags: ["Security"]
    }
  }, async (req) => service.listPermissions());

  fastify.post('/permissions', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("security:create")],
    schema: {
      description: "Créer une permission",
      body: permissionCreateBodySchema,
      tags: ["Security"]
    }
  }, async (req) => service.createPermission(req.body));

  fastify.post('/roles/:roleId/permissions/:permissionId', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("security:update")],
    schema: {
      description: "Assigner une permission à un rôle",
      params: {
        type: "object",
        required: ["roleId", "permissionId"],
        additionalProperties: false,
        properties: {
          roleId: { type: "integer", minimum: 1 },
          permissionId: { type: "integer", minimum: 1 }
        }
      },
      tags: ["Security"]
    }
  }, async (req) => {
    const { roleId, permissionId } = req.params;
    return service.assignPermission(Number(roleId), Number(permissionId));
  });

  fastify.post('/users/:userId/roles/:roleId', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("security:update")],
    schema: {
      description: "Assigner un rôle à un utilisateur",
      params: {
        type: "object",
        required: ["userId", "roleId"],
        additionalProperties: false,
        properties: {
          userId: { type: "integer", minimum: 1 },
          roleId: { type: "integer", minimum: 1 }
        }
      },
      tags: ["Security"]
    }
  }, async (req) => {
    const { userId, roleId } = req.params;
    return service.assignRole(Number(userId), Number(roleId));
  });
}

module.exports = securityRoutes;
