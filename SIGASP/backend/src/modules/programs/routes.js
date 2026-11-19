/**
 * Routes module for programs.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const ProgramService = require('./service');

async function programRoutes(fastify, options) {
  const programService = new ProgramService(fastify.db);

  const programBodySchema = {
    type: 'object',
    required: ['name'],
    additionalProperties: false,
    properties: {
      name: { type: 'string', maxLength: 255 },
      description: { type: 'string' },
      start_date: { type: 'string', format: 'date' },
      end_date: { type: 'string', format: 'date' },
      status: { type: 'string', enum: ['PLANNED', 'ACTIVE', 'COMPLETED', 'CANCELLED'] },
      funding_source_id: { type: 'integer', minimum: 1 },
      implementing_partner_id: { type: 'integer', minimum: 1 }
    }
  };

  const programUpdateSchema = {
    ...programBodySchema,
    required: [],
    minProperties: 1
  };

  fastify.get('/', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('programs:read')],
    schema: {
      description: 'Lister les programmes de l’organisation',
      tags: ['Programs']
    }
  }, async (request) => {
    return programService.listPrograms(request.user.organizationId);
  });

  fastify.get('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('programs:read')],
    schema: {
      description: 'Obtenir un programme par ID',
      tags: ['Programs'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'integer', minimum: 1 }
        }
      }
    }
  }, async (request) => {
    return programService.getProgramById(Number(request.params.id), request.user.organizationId);
  });

  fastify.post('/', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('programs:create')],
    schema: {
      description: 'Créer un programme',
      tags: ['Programs'],
      body: programBodySchema
    }
  }, async (request, reply) => {
    const program = await fastify.withTenantContext(request.user, async (trx) =>
      programService.createProgram(request.user.organizationId, request.body)
    );
    reply.code(201);
    return program;
  });

  fastify.put('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('programs:update')],
    schema: {
      description: 'Mettre à jour un programme',
      tags: ['Programs'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'integer', minimum: 1 }
        }
      },
      body: programUpdateSchema
    }
  }, async (request) => {
    return fastify.withTenantContext(request.user, async (trx) =>
      programService.updateProgram(Number(request.params.id), request.user.organizationId, request.body)
    );
  });

  fastify.delete('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('programs:delete')],
    schema: {
      description: 'Supprimer un programme',
      tags: ['Programs'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'integer', minimum: 1 }
        }
      }
    }
  }, async (request) => {
    return fastify.withTenantContext(request.user, async (trx) =>
      programService.deleteProgram(Number(request.params.id), request.user.organizationId)
    );
  });
}

module.exports = programRoutes;
