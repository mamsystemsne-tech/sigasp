/**
 * Routes module for grants.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const GrantService = require('./service');

async function grantRoutes(fastify, options) {
  const service = new GrantService(fastify.db);

  const bodySchema = {
    type: 'object',
    required: ['title', 'amount'],
    additionalProperties: false,
    properties: {
      title: { type: 'string', maxLength: 255 },
      reference: { type: 'string', maxLength: 150 },
      program_id: { type: 'integer', minimum: 1 },
      donor_id: { type: 'integer', minimum: 1 },
      amount: { type: 'number' },
      currency: { type: 'string', maxLength: 10 },
      start_date: { type: 'string', format: 'date' },
      end_date: { type: 'string', format: 'date' },
      status: { type: 'string', enum: ['OPEN', 'CLOSED', 'CANCELLED'] }
    }
  };

  const updateSchema = { ...bodySchema, required: [], minProperties: 1 };

  fastify.get('/', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('grants:read')],
    schema: { description: 'Lister les grants', tags: ['Grants'] }
  }, async (request) => service.listGrants(request.user.organizationId));

  fastify.get('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('grants:read')],
    schema: { description: 'Obtenir un grant par ID', tags: ['Grants'] }
  }, async (request) => service.getGrantById(Number(request.params.id), request.user.organizationId));

  fastify.post('/', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('grants:create')],
    schema: { description: 'Créer un grant', tags: ['Grants'], body: bodySchema }
  }, async (request, reply) => {
    const created = await fastify.withTenantContext(request.user, async (trx) =>
      service.createGrant(request.user.organizationId, request.body)
    );
    reply.code(201);
    return created;
  });

  fastify.put('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('grants:update')],
    schema: { description: 'Mettre à jour un grant', tags: ['Grants'], body: updateSchema }
  }, async (request) => fastify.withTenantContext(request.user, async (trx) =>
    service.updateGrant(Number(request.params.id), request.user.organizationId, request.body)
  ));

  fastify.delete('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('grants:delete')],
    schema: { description: 'Supprimer un grant', tags: ['Grants'] }
  }, async (request) => fastify.withTenantContext(request.user, async (trx) =>
    service.deleteGrant(Number(request.params.id), request.user.organizationId)
  ));
}

module.exports = grantRoutes;
