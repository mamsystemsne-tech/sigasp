/**
 * Controller module for purchase-requests.
 *
 * Ordonne les opérations de traitement de requêtes et agit comme couche
 * intermédiaire entre les routes et le service.
 */

const PurchaseRequestsService = require('./service');

class PurchaseRequestsController {
  constructor(db) {
    this.service = new PurchaseRequestsService(db);
  }

  // GET /api/purchase-requests
  async getPurchaseRequests(req, reply) {
    try {
      const filters = {
        status: req.query.status,
        priority: req.query.priority,
        requester_id: req.query.requester_id,
        date_from: req.query.date_from,
        date_to: req.query.date_to,
        search: req.query.search,
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 20,
        sortBy: req.query.sortBy || 'created_at',
        sortOrder: req.query.sortOrder || 'desc'
      };

      const userId = Number(req.user.sub);
      const userRole = req.user.role;
      const organizationId = req.user.organizationId;

      const result = await this.service.getPurchaseRequests(filters, userId, userRole, organizationId);
      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: error.message });
    }
  }

  // GET /api/purchase-requests/:id
  async getPurchaseRequestById(req, reply) {
    try {
      const { id } = req.params;
      const userId = Number(req.user.sub);
      const userRole = req.user.role;
      const organizationId = req.user.organizationId;

      const request = await this.service.getPurchaseRequestById(id, organizationId);

      if (!request) {
        return reply.code(404).send({ error: 'Purchase request not found' });
      }

      // Vérifier les permissions
      if (userRole === 'AGENT' && request.requester_id !== userId) {
        return reply.code(403).send({ error: 'Access denied' });
      }

      reply.send(request);
    } catch (error) {
      reply.code(500).send({ error: error.message });
    }
  }

  // POST /api/purchase-requests
  async createPurchaseRequest(req, reply) {
    try {
      const data = req.body;
      const userId = Number(req.user.sub);
      const organizationId = req.user.organizationId;

      const request = await this.service.createPurchaseRequest(data, userId, organizationId);
      reply.code(201).send(request);
    } catch (error) {
      reply.code(500).send({ error: error.message });
    }
  }

  // PUT /api/purchase-requests/:id
  async updatePurchaseRequest(req, reply) {
    try {
      const { id } = req.params;
      const data = req.body;
      const userId = Number(req.user.sub);
      const userRole = req.user.role;
      const organizationId = req.user.organizationId;

      const request = await this.service.updatePurchaseRequest(id, data, userId, userRole, organizationId);
      reply.send(request);
    } catch (error) {
      reply.code(500).send({ error: error.message });
    }
  }

  // DELETE /api/purchase-requests/:id
  async deletePurchaseRequest(req, reply) {
    try {
      const { id } = req.params;
      const userId = Number(req.user.sub);
      const userRole = req.user.role;
      const organizationId = req.user.organizationId;

      await this.service.deletePurchaseRequest(id, userId, userRole, organizationId);
      reply.send({ success: true });
    } catch (error) {
      reply.code(500).send({ error: error.message });
    }
  }

  // POST /api/purchase-requests/:id/submit
  async submitForApproval(req, reply) {
    try {
      const { id } = req.params;
      const userId = Number(req.user.sub);
      const userRole = req.user.role;
      const organizationId = req.user.organizationId;

      const request = await this.service.submitForApproval(id, userId, userRole, organizationId);
      reply.send(request);
    } catch (error) {
      reply.code(500).send({ error: error.message });
    }
  }

  // POST /api/purchase-requests/:id/approve
  async approveRequest(req, reply) {
    try {
      const { id } = req.params;
      const approvalData = req.body;
      const userId = Number(req.user.sub);
      const organizationId = req.user.organizationId;

      const request = await this.service.approveRequest(id, approvalData, userId, organizationId);
      reply.send(request);
    } catch (error) {
      reply.code(500).send({ error: error.message });
    }
  }

  // POST /api/purchase-requests/:id/reject
  async rejectRequest(req, reply) {
    try {
      const { id } = req.params;
      const rejectionData = req.body;
      const userId = Number(req.user.sub);
      const organizationId = req.user.organizationId;

      const request = await this.service.rejectRequest(id, rejectionData, userId, organizationId);
      reply.send(request);
    } catch (error) {
      reply.code(500).send({ error: error.message });
    }
  }
}

module.exports = PurchaseRequestsController;
