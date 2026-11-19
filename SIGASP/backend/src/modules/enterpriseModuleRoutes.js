/**
 * Factory de routes pour les modules enterprise.
 *
 * Génère des routes dynamiques exposant les ressources et workflows d'un
 * domaine spécifique.
 */

function buildEnterpriseModuleRoutes({ moduleName, permission, resources, workflows = [] }) {
  return async function enterpriseModuleRoutes(fastify) {
    const allowedResources = new Map(resources.map((resource) => [resource.name, resource]));

    fastify.get('/', {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission(permission)],
      schema: {
        description: `Lister les ressources du domaine ${moduleName}`,
        tags: [moduleName]
      }
    }, async () => ({
      module: moduleName,
      resources: resources.map(({ name, table, description }) => ({ name, table, description })),
      workflows
    }));

    fastify.get('/:resource', {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission(permission)],
      schema: {
        description: `Obtenir un aperçu tenant-aware d'une ressource du domaine ${moduleName}`,
        tags: [moduleName],
        params: {
          type: 'object',
          required: ['resource'],
          additionalProperties: false,
          properties: {
            resource: { type: 'string' }
          }
        }
      }
    }, async (request, reply) => {
      const resource = allowedResources.get(request.params.resource);
      if (!resource) {
        return reply.code(404).send({ error: 'Ressource inconnue' });
      }

      const query = fastify.db(resource.table).count('* as count');
      if (request.user?.organizationId) {
        query.where({ organization_id: request.user.organizationId });
      }
      if (resource.softDelete !== false) {
        query.whereNull('deleted_at');
      }

      const [{ count }] = await query;
      return {
        module: moduleName,
        resource: resource.name,
        table: resource.table,
        count: Number(count || 0)
      };
    });
  };
}

module.exports = buildEnterpriseModuleRoutes;
