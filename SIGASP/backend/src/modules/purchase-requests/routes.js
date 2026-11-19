/**
 * Routes module for purchase-requests.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const PurchaseRequestsController = require('./controller');

async function purchaseRequestsRoutes(fastify) {
  const controller = new PurchaseRequestsController(fastify.db);

  // Routes pour les demandes d'achat
  fastify.get(
    '/',
    { preHandler: [fastify.authenticate, fastify.auth.requirePermission('purchase-requests:read')] },
    controller.getPurchaseRequests.bind(controller)
  );

  fastify.get(
    '/:id',
    { preHandler: [fastify.authenticate, fastify.auth.requirePermission('purchase-requests:read')] },
    controller.getPurchaseRequestById.bind(controller)
  );

  fastify.post(
    '/',
    { preHandler: [fastify.authenticate, fastify.auth.requirePermission('purchase-requests:create')] },
    controller.createPurchaseRequest.bind(controller)
  );

  fastify.put(
    '/:id',
    { preHandler: [fastify.authenticate, fastify.auth.requirePermission('purchase-requests:update')] },
    controller.updatePurchaseRequest.bind(controller)
  );

  fastify.delete(
    '/:id',
    { preHandler: [fastify.authenticate, fastify.auth.requirePermission('purchase-requests:delete')] },
    controller.deletePurchaseRequest.bind(controller)
  );

  // Routes pour le workflow d'approbation
  fastify.post(
    '/:id/submit',
    { preHandler: [fastify.authenticate, fastify.auth.requirePermission('purchase-requests:create')] },
    controller.submitForApproval.bind(controller)
  );

  fastify.post(
    '/:id/approve',
    { preHandler: [fastify.authenticate, fastify.auth.requirePermission('purchase-requests:approve')] },
    controller.approveRequest.bind(controller)
  );

  fastify.post(
    '/:id/reject',
    { preHandler: [fastify.authenticate, fastify.auth.requirePermission('purchase-requests:approve')] },
    controller.rejectRequest.bind(controller)
  );
}

module.exports = purchaseRequestsRoutes;
