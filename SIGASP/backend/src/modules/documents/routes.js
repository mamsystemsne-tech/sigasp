/**
 * Routes module for documents.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildDocumentsRepository = require("./repository");
const buildDocumentsService = require("./service");
const {
  documentCreateBodySchema,
  documentEntityParamsSchema,
  documentQuerySchema,
  documentUpdateBodySchema,
  idParamSchema,
  paymentIdParamSchema,
  purchaseIdParamSchema
} = require("../../common/httpSchemas");

async function documentsRoutes(fastify) {
  const documentsRepository = buildDocumentsRepository(fastify.db);
  const service = buildDocumentsService({ documentsRepository });

  fastify.get(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("documents:read")],
      schema: { querystring: documentQuerySchema }
    },
    async (request) => {
      const filters = {
        type: request.query.type,
        linkedModule: request.query.linkedModule,
        linkedEntityId: request.query.linkedEntityId ? Number(request.query.linkedEntityId) : undefined,
        status: request.query.status
      };
      return service.list(request.user.organizationId, filters);
    }
  );

  fastify.get(
    "/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("documents:read")],
      schema: { params: idParamSchema }
    },
    async (request) => service.getById(Number(request.params.id), request.user.organizationId)
  );

  fastify.get(
    "/entity/:module/:entityId",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("documents:read")],
      schema: { params: documentEntityParamsSchema }
    },
    async (request) => service.findByEntity(
      request.user.organizationId,
      request.params.module,
      Number(request.params.entityId)
    )
  );

  fastify.post(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("documents:create")],
      schema: { body: documentCreateBodySchema }
    },
    async (request, reply) => {
      reply.code(201);
      return fastify.withTenantContext(request.user, async (trx) =>
        service.create(request.body, request.user, request.user.sub, trx)
      );
    }
  );

  fastify.patch(
    "/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("documents:update")],
      schema: { params: idParamSchema, body: documentUpdateBodySchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.update(Number(request.params.id), request.user.organizationId, request.body, trx)
      )
  );

  fastify.delete(
    "/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("documents:delete")],
      schema: { params: idParamSchema }
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        service.remove(Number(request.params.id), request.user.organizationId, trx)
      )
  );

  // Routes spécialisées pour les types courants
  fastify.post(
    "/invoice/:purchaseId",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("documents:create")],
      schema: { params: purchaseIdParamSchema, body: documentCreateBodySchema }
    },
    async (request, reply) => {
      reply.code(201);
      return fastify.withTenantContext(request.user, async (trx) =>
        service.createInvoice(
          request.user,
          Number(request.params.purchaseId),
          request.body,
          request.user.sub,
          trx
        )
      );
    }
  );

  fastify.post(
    "/receipt/:paymentId",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("documents:create")],
      schema: { params: paymentIdParamSchema, body: documentCreateBodySchema }
    },
    async (request, reply) => {
      reply.code(201);
      return fastify.withTenantContext(request.user, async (trx) =>
        service.createReceipt(
          request.user,
          Number(request.params.paymentId),
          request.body,
          request.user.sub,
          trx
        )
      );
    }
  );

  fastify.post(
    "/:id/attachments",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("documents:create")]
    },
    async (request, reply) => {
      reply.code(201);
      return fastify.withTenantContext(request.user, async (trx) =>
        service.createAttachment(
          {
            ...request.body,
            documentId: Number(request.params.id)
          },
          request.user,
          request.user.sub,
          trx
        )
      );
    }
  );

  fastify.get(
    "/:id/attachments",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("documents:read")]
    },
    async (request) => service.listAttachments(request.user.organizationId, Number(request.params.id))
  );

  fastify.post(
    "/:id/versions",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("documents:create")]
    },
    async (request, reply) => {
      reply.code(201);
      return fastify.withTenantContext(request.user, async (trx) =>
        service.createVersion(
          {
            ...request.body,
            documentId: Number(request.params.id),
            versionNumber: Number(request.body.versionNumber)
          },
          request.user,
          request.user.sub,
          trx
        )
      );
    }
  );

  fastify.get(
    "/:id/versions",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("documents:read")]
    },
    async (request) => service.listVersions(request.user.organizationId, Number(request.params.id))
  );

  fastify.post(
    "/:id/links",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("documents:create")]
    },
    async (request, reply) => {
      reply.code(201);
      return fastify.withTenantContext(request.user, async (trx) =>
        service.createLink(
          {
            sourceDocumentId: Number(request.params.id),
            targetDocumentId: Number(request.body.targetDocumentId),
            relationType: request.body.relationType
          },
          request.user,
          request.user.sub,
          trx
        )
      );
    }
  );

  fastify.get(
    "/:id/links",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("documents:read")]
    },
    async (request) => service.listLinks(request.user.organizationId, Number(request.params.id))
  );
}

module.exports = documentsRoutes;
