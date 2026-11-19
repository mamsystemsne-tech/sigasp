/**
 * Routes module for projects.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const ProjectService = require('./service');

async function projectRoutes(fastify, options) {
  const projectService = new ProjectService(fastify.db);

  // GET /projects - Lister tous les projets de l'organisation
  fastify.get('/projects', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("projects:read")],
    schema: {
      description: 'Lister tous les projets de l\'organisation',
      tags: ['Projects'],
      response: {
        200: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'integer' },
              organization_id: { type: 'integer' },
              name: { type: 'string' },
              description: { type: 'string' },
              status: { type: 'string', enum: ['ACTIVE', 'COMPLETED', 'CANCELLED'] },
              created_at: { type: 'string', format: 'date-time' },
              updated_at: { type: 'string', format: 'date-time' }
            }
          }
        }
      }
    }
  }, async (request, reply) => {
    const organizationId = request.user.organizationId;
    return projectService.getAllProjects(organizationId);
  });

  // GET /projects/:id - Obtenir un projet par ID
  fastify.get('/projects/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("projects:read")],
    schema: {
      description: 'Obtenir un projet par ID',
      tags: ['Projects'],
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
            organization_id: { type: 'integer' },
            name: { type: 'string' },
            description: { type: 'string' },
            status: { type: 'string', enum: ['ACTIVE', 'COMPLETED', 'CANCELLED'] },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    return projectService.getProjectById(id, organizationId);
  });

  // POST /projects - Créer un nouveau projet
  fastify.post('/projects', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('projects:create')],
    schema: {
      description: 'Créer un nouveau projet',
      tags: ['Projects'],
      body: {
        type: 'object',
        properties: {
          name: { type: 'string', maxLength: 255 },
          description: { type: 'string', maxLength: 1000 },
          status: { type: 'string', enum: ['ACTIVE', 'COMPLETED', 'CANCELLED'] }
        },
        required: ['name']
      },
      response: {
        201: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            organization_id: { type: 'integer' },
            name: { type: 'string' },
            description: { type: 'string' },
            status: { type: 'string' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  }, async (request, reply) => {
    const organizationId = request.user.organizationId;
    const project = await projectService.createProject(organizationId, request.body);
    reply.code(201);
    return project;
  });

  // PUT /projects/:id - Mettre à jour un projet
  fastify.put('/projects/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('projects:update')],
    schema: {
      description: 'Mettre à jour un projet',
      tags: ['Projects'],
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
          description: { type: 'string', maxLength: 1000 },
          status: { type: 'string', enum: ['ACTIVE', 'COMPLETED', 'CANCELLED'] }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            organization_id: { type: 'integer' },
            name: { type: 'string' },
            description: { type: 'string' },
            status: { type: 'string' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    return projectService.updateProject(id, organizationId, request.body);
  });

  // DELETE /projects/:id - Supprimer un projet
  fastify.delete('/projects/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('projects:delete')],
    schema: {
      description: 'Supprimer un projet',
      tags: ['Projects'],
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
    const organizationId = request.user.organizationId;
    return projectService.deleteProject(id, organizationId);
  });
}

module.exports = projectRoutes;
