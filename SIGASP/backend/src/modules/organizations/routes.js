/**
 * Routes module for organizations.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const crypto = require('crypto');
const OrganizationService = require('./service');

async function organizationRoutes(fastify, options) {
  const organizationService = new OrganizationService(fastify.db);

  // GET '' - Lister toutes les organisations
  fastify.get('', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('organizations:read')],
    schema: {
      description: 'Lister toutes les organisations',
      tags: ['Organizations'],
      response: {
        200: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'integer' },
              name: { type: 'string' },
              country: { type: 'string' },
              plan: { type: 'string', enum: ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE'] },
              subscription_status: { type: 'string', enum: ['ACTIVE', 'TRIAL', 'SUSPENDED', 'CANCELLED'] },
              created_at: { type: 'string', format: 'date-time' },
              updated_at: { type: 'string', format: 'date-time' }
            }
          }
        }
      }
    }
  }, async (request, reply) => {
    return organizationService.getAllOrganizations();
  });

  // GET /current - Obtenir l'organisation de l'utilisateur connecté
  fastify.get('/current', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('organizations:read')],
    schema: {
      description: 'Obtenir l\'organisation de l\'utilisateur connecté',
      tags: ['Organizations'],
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            country: { type: 'string' },
            plan: { type: 'string' },
            subscription_status: { type: 'string' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  }, async (request, reply) => {
    return organizationService.getCurrentOrganization(request.user.id);
  });

  // GET /:id - Obtenir une organisation par ID
  fastify.get('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('organizations:read')],
    schema: {
      description: 'Obtenir une organisation par ID',
      tags: ['Organizations'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'integer' }
        },
        required: ['id']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            country: { type: 'string' },
            plan: { type: 'string', enum: ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE'] },
            subscription_status: { type: 'string', enum: ['ACTIVE', 'TRIAL', 'SUSPENDED', 'CANCELLED'] },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  }, async (request, reply) => {
    const { id } = request.params;
    return organizationService.getOrganizationById(id);
  });

  // POST '' - Créer une nouvelle organisation
  fastify.post('', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('organizations:create')],
    schema: {
      description: 'Créer une nouvelle organisation',
      tags: ['Organizations'],
      body: {
        type: 'object',
        properties: {
          name: { type: 'string', maxLength: 255 },
          country: { type: 'string', maxLength: 100 },
          plan: { type: 'string', enum: ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE'] },
          subscription_status: { type: 'string', enum: ['ACTIVE', 'TRIAL', 'SUSPENDED', 'CANCELLED'] }
        },
        required: ['name']
      },
      response: {
        201: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            country: { type: 'string' },
            plan: { type: 'string' },
            subscription_status: { type: 'string' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  }, async (request, reply) => {
    const newTenantId = crypto.randomUUID ? crypto.randomUUID() : require('uuid').v4();

    const organization = await fastify.withTenantContext({ tenantId: newTenantId }, async (trx) =>
      organizationService.createOrganization({
        ...request.body,
        tenant_id: newTenantId
      }, trx)
    );

    reply.code(201);
    return organization;
  });

  // PUT /:id - Mettre à jour une organisation
  fastify.put('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('organizations:update')],
    schema: {
      description: 'Mettre à jour une organisation',
      tags: ['Organizations'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'integer' }
        },
        required: ['id']
      },
      body: {
        type: 'object',
        properties: {
          name: { type: 'string', maxLength: 255 },
          country: { type: 'string', maxLength: 100 },
          plan: { type: 'string', enum: ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE'] },
          subscription_status: { type: 'string', enum: ['ACTIVE', 'TRIAL', 'SUSPENDED', 'CANCELLED'] }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            country: { type: 'string' },
            plan: { type: 'string' },
            subscription_status: { type: 'string' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  }, async (request, reply) => {
    const { id } = request.params;
    return organizationService.updateOrganization(id, request.body);
  });

  // DELETE /:id - Supprimer une organisation
  fastify.delete('/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('organizations:delete')],
    schema: {
      description: 'Supprimer une organisation',
      tags: ['Organizations'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'integer' }
        },
        required: ['id']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' }
          }
        }
      }
    }
  }, async (request, reply) => {
    const { id } = request.params;
    return organizationService.deleteOrganization(id);
  });

}

module.exports = organizationRoutes;
