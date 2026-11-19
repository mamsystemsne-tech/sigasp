/**
 * Routes module for donors.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const DonorService = require('./service');

async function donorRoutes(fastify, options) {
  const donorService = new DonorService(fastify.db);

  const donorBodySchema = {
    type: 'object',
    required: ['name'],
    additionalProperties: false,
    properties: {
      name: { type: 'string', maxLength: 255 },
      type: { type: 'string', enum: ['GOVERNMENT', 'UN_AGENCY', 'NGO', 'PRIVATE', 'FOUNDATION', 'OTHER'] },
      country: { type: 'string', maxLength: 100 },
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'] },
      website: { type: 'string', maxLength: 255 },
      contact_email: { type: 'string', format: 'email' },
      contact_phone: { type: 'string', maxLength: 50 }
    }
  };

  const donorUpdateSchema = {
    ...donorBodySchema,
    required: [],
    minProperties: 1
  };

  fastify.get('/', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('donors:read')],
    schema: {
      description: 'Lister les donateurs',
      tags: ['Donors']
    }
  }, async (request) => donorService.listDonors(request.user.organizationId));

  fastify.get('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('donors:read')],
    schema: {
      description: 'Obtenir un donateur par ID',
      tags: ['Donors'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'integer', minimum: 1 }
        }
      }
    }
  }, async (request) => donorService.getDonorById(Number(request.params.id), request.user.organizationId));

  fastify.post('/', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('donors:create')],
    schema: {
      description: 'Créer un donateur',
      tags: ['Donors'],
      body: donorBodySchema
    }
  }, async (request, reply) => {
    const donor = await fastify.withTenantContext(request.user, async (trx) =>
      donorService.createDonor(request.user.organizationId, request.body)
    );
    reply.code(201);
    return donor;
  });

  fastify.put('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('donors:update')],
    schema: {
      description: 'Mettre à jour un donateur',
      tags: ['Donors'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'integer', minimum: 1 }
        }
      },
      body: donorUpdateSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, async (trx) =>
    donorService.updateDonor(Number(request.params.id), request.user.organizationId, request.body)
  ));

  fastify.delete('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('donors:delete')],
    schema: {
      description: 'Supprimer un donateur',
      tags: ['Donors'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'integer', minimum: 1 }
        }
      }
    }
  }, async (request) => fastify.withTenantContext(request.user, async (trx) =>
    donorService.deleteDonor(Number(request.params.id), request.user.organizationId)
  ));
}

module.exports = donorRoutes;
