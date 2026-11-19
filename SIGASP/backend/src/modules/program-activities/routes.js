/**
 * Routes module for program-activities.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const ProgramActivityService = require('./service');

async function programActivitiesRoutes(fastify, options) {
  const service = new ProgramActivityService(fastify.db);

  const bodySchema = {
    type: 'object',
    required: ['name'],
    additionalProperties: false,
    properties: {
      name: { type: 'string', maxLength: 255 },
      description: { type: 'string' },
      start_date: { type: 'string', format: 'date' },
      end_date: { type: 'string', format: 'date' },
      status: { type: 'string', enum: ['PLANNED', 'ACTIVE', 'COMPLETED', 'CANCELLED'] },
      program_id: { type: 'integer', minimum: 1 },
      assigned_to: { type: 'integer', minimum: 1 }
    }
  };

  const updateSchema = { ...bodySchema, required: [], minProperties: 1 };

  fastify.get('/', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('program_activities:read')],
    schema: { description: 'Lister les activités', tags: ['ProgramActivities'] }
  }, async (request) => service.listActivities(request.user.organizationId, request.query.program_id));

  fastify.get('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('program_activities:read')],
    schema: { description: 'Obtenir une activité par ID', tags: ['ProgramActivities'] }
  }, async (request) => service.getActivityById(Number(request.params.id), request.user.organizationId));

  fastify.post('/', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('program_activities:create')],
    schema: { description: 'Créer une activité', tags: ['ProgramActivities'], body: bodySchema }
  }, async (request, reply) => {
    const created = await fastify.withTenantContext(request.user, async (trx) =>
      service.createActivity(request.user.organizationId, request.body)
    );
    reply.code(201);
    return created;
  });

  fastify.put('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('program_activities:update')],
    schema: { description: 'Mettre à jour une activité', tags: ['ProgramActivities'], body: updateSchema }
  }, async (request) => fastify.withTenantContext(request.user, async (trx) =>
    service.updateActivity(Number(request.params.id), request.user.organizationId, request.body)
  ));

  fastify.delete('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('program_activities:delete')],
    schema: { description: 'Supprimer une activité', tags: ['ProgramActivities'] }
  }, async (request) => fastify.withTenantContext(request.user, async (trx) =>
    service.deleteActivity(Number(request.params.id), request.user.organizationId)
  ));
}

module.exports = programActivitiesRoutes;
