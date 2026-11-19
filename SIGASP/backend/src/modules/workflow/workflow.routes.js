// Routes Fastify pour le module workflow (scaffold)

async function routes(fastify, opts) {
  const repo = fastify.di && fastify.di.workflowRepo; // dépendance via DI
  const events = fastify.di && fastify.di.eventBus;
  const { WorkflowService } = require('./workflow.service');
  const service = new WorkflowService(repo, events);

  // SDL endpoint: list workflows
  fastify.get(
    '/',
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission('workflow:read')]
    },
    async () => {
      try {
        const definitions = await service.repo.listDefinitions();
        return {
          status: 'success',
          data: {
            definitions: definitions || [],
            timestamp: new Date().toISOString()
          }
        };
      } catch (error) {
        return {
          status: 'error',
          message: error.message,
          data: { definitions: [] }
        };
      }
    }
  );

  fastify.get(
    '/definitions',
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission('workflow:read')]
    },
    async () => service.repo.listDefinitions()
  );

  fastify.get(
    '/definitions/:id',
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission('workflow:read')]
    },
    async (request) => service.repo.getDefinitionWithRelations(Number(request.params.id))
  );

  fastify.post(
    '/definitions',
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission('workflow:create')]
    },
    async (request, reply) => {
      reply.code(201);
      return service.defineDefinition(request.body, request.user && request.user.id);
    }
  );

  fastify.get(
    '/instances',
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission('workflow:read')]
    },
    async (request) => service.repo.listInstances({
      definitionId: request.query.definitionId ? Number(request.query.definitionId) : undefined,
      state: request.query.state
    })
  );

  fastify.get(
    '/instances/:id',
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission('workflow:read')]
    },
    async (request) => service.repo.getInstanceById(Number(request.params.id))
  );

  fastify.post(
    '/instances',
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission('workflow:create')]
    },
    async (request, reply) => {
      reply.code(201);
      const { definitionId, payload } = request.body;
      return service.createInstance(Number(definitionId), payload || {}, request.user && request.user.id);
    }
  );

  fastify.post(
    '/instances/:id/transition',
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission('workflow:update')]
    },
    async (request) => {
      const id = Number(request.params.id);
      const { toState } = request.body;
      return service.transitionInstance(id, toState, request.user && request.user.id);
    }
  );
}

module.exports = routes;
