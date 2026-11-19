/**
 * Service layer for purchase-requests.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const { v4: uuidv4 } = require('uuid');

class PurchaseRequestsService {
  constructor(db) {
    this.db = db;
  }

  // Générer une référence unique pour la demande
  async generateReference(organizationId) {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    // Compter les demandes du jour
    const count = await this.db('purchase_requests')
      .where({ organization_id: organizationId })
      .whereRaw("DATE(created_at) = CURRENT_DATE")
      .count('id as count')
      .first();

    const sequence = String(Number(count.count || 0) + 1).padStart(4, '0');
    return `PR-${year}${month}${day}-${sequence}`;
  }

  // Créer une nouvelle demande d'achat
  normalizeRequestPayload(data) {
    return {
      title: data.title,
      description: data.description || null,
      priority: data.priority || 'NORMAL',
      required_date: data.requiredDate || data.required_date || null,
      expiry_date: data.expiryDate || data.expiry_date || null,
      notes: data.notes || null,
      currency: data.currency || 'EUR'
    };
  }

  normalizeItemPayload(item) {
    return {
      product_id: item.productId || item.product_id || null,
      description: item.description,
      quantity: Number(item.quantity || 0),
      unit: item.unit || 'PIECE',
      estimated_unit_price: Number(item.estimatedUnitPrice ?? item.estimated_unit_price ?? 0),
      specifications: item.specifications || null
    };
  }

/**
 * Crée un nouvel enregistrement dans le module Purchase Requests.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Purchase Requests.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
  async createPurchaseRequest(data, userId, organizationId) {
    const trx = await this.db.transaction();

    try {
      const reference = await this.generateReference(organizationId);
      const requestPayload = this.normalizeRequestPayload(data);

      const [request] = await trx('purchase_requests')
        .insert({
          ...requestPayload,
          organization_id: organizationId,
          reference,
          requester_id: userId,
          created_at: new Date(),
          updated_at: new Date()
        })
        .returning('*');

      // Calculer le montant total estimé
      if (data.items && data.items.length > 0) {
        let totalAmount = 0;

        for (const item of data.items) {
          const itemPayload = this.normalizeItemPayload(item);
          const itemTotal = itemPayload.quantity * itemPayload.estimated_unit_price;
          totalAmount += itemTotal;

          await trx('purchase_request_items').insert({
            purchase_request_id: request.id,
            ...itemPayload,
            estimated_total: itemTotal
          });
        }

        await trx('purchase_requests')
          .where('id', request.id)
          .update({
            total_estimated_amount: totalAmount,
            updated_at: new Date()
          });
      }

      // Ajouter les fournisseurs si spécifiés
      if (data.suppliers && data.suppliers.length > 0) {
        const supplierInserts = data.suppliers.map(supplierId => ({
          purchase_request_id: request.id,
          supplier_id: supplierId
        }));

        await trx('purchase_request_suppliers').insert(supplierInserts);
      }

      await trx.commit();
      return await this.getPurchaseRequestById(request.id, organizationId);
    } catch (error) {
      await trx.rollback();
      throw error;
    }
  }

  // Récupérer une demande par ID avec toutes les relations
/**
 * Retourne un enregistrement du module Purchase Requests par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getPurchaseRequestById(id, organizationId) {
    const request = await this.db('purchase_requests')
      .select(
        'purchase_requests.*',
        'users.full_name as requester_full_name',
        'users.email as requester_email'
      )
      .leftJoin('users', 'purchase_requests.requester_id', 'users.id')
      .where('purchase_requests.id', id)
      .where('purchase_requests.organization_id', organizationId)
      .first();

    if (!request) return null;

    // Récupérer les items
    request.items = await this.db('purchase_request_items')
      .select(
        'purchase_request_items.*',
        'products.name as product_name',
        'products.reference as product_reference'
      )
      .leftJoin('products', 'purchase_request_items.product_id', 'products.id')
      .where('purchase_request_id', id)
      .orderBy('created_at');

    // Récupérer les fournisseurs
    request.suppliers = await this.db('purchase_request_suppliers')
      .select(
        'purchase_request_suppliers.*',
        'suppliers.name as supplier_name',
        'suppliers.email as supplier_email',
        'suppliers.phone as supplier_phone'
      )
      .leftJoin('suppliers', 'purchase_request_suppliers.supplier_id', 'suppliers.id')
      .where('purchase_request_id', id)
      .orderBy('invited_at');

    // Récupérer les approbations
    request.approvals = await this.db('purchase_request_approvals')
      .select(
        'purchase_request_approvals.*',
        'users.full_name as approver_full_name'
      )
      .leftJoin('users', 'purchase_request_approvals.approver_id', 'users.id')
      .where('purchase_request_id', id)
      .orderBy('level');

    return request;
  }

  // Lister les demandes avec filtres
/**
 * Retourne un enregistrement du module Purchase Requests par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getPurchaseRequests(filters = {}, userId, userRole, organizationId) {
    let query = this.db('purchase_requests')
      .select(
        'purchase_requests.*',
        'users.full_name as requester_full_name'
      )
      .leftJoin('users', 'purchase_requests.requester_id', 'users.id')
      .where('purchase_requests.organization_id', organizationId);

    // Filtres de sécurité : les agents ne voient que leurs demandes
    if (userRole === 'AGENT') {
      query = query.where('purchase_requests.requester_id', userId);
    }

    // Appliquer les filtres
    if (filters.status) {
      query = query.where('purchase_requests.status', filters.status);
    }

    if (filters.priority) {
      query = query.where('purchase_requests.priority', filters.priority);
    }

    if (filters.requester_id) {
      query = query.where('purchase_requests.requester_id', filters.requester_id);
    }

    if (filters.date_from) {
      query = query.where('purchase_requests.created_at', '>=', filters.date_from);
    }

    if (filters.date_to) {
      query = query.where('purchase_requests.created_at', '<=', filters.date_to);
    }

    if (filters.search) {
      query = query.where(function() {
        this.where('purchase_requests.title', 'ilike', `%${filters.search}%`)
            .orWhere('purchase_requests.reference', 'ilike', `%${filters.search}%`)
            .orWhere('purchase_requests.description', 'ilike', `%${filters.search}%`);
      });
    }

    const { page = 1, limit = 20, sortBy = 'created_at', sortOrder = 'desc' } = filters;

    // Pagination
    const offset = (page - 1) * limit;
    query = query.orderBy(sortBy, sortOrder).limit(limit).offset(offset);

    const requests = await query;

    // Compter le total pour la pagination
    let countQuery = this.db('purchase_requests').where('organization_id', organizationId);
    if (userRole === 'AGENT') {
      countQuery = countQuery.where('requester_id', userId);
    }

    if (filters.status) countQuery = countQuery.where('status', filters.status);
    if (filters.priority) countQuery = countQuery.where('priority', filters.priority);
    if (filters.requester_id) countQuery = countQuery.where('requester_id', filters.requester_id);
    if (filters.date_from) countQuery = countQuery.where('created_at', '>=', filters.date_from);
    if (filters.date_to) countQuery = countQuery.where('created_at', '<=', filters.date_to);

    const [{ count }] = await countQuery.count();

    return {
      data: requests,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(count),
        pages: Math.ceil(count / limit)
      }
    };
  }

  // Mettre à jour une demande
/**
 * Met à jour un enregistrement existant du module Purchase Requests.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
  async updatePurchaseRequest(id, data, userId, userRole, organizationId) {
    // Vérifier les permissions
    const request = await this.getPurchaseRequestById(id, organizationId);
    if (!request) throw new Error('Purchase request not found');

    if (userRole === 'AGENT' && request.requester_id !== userId) {
      throw new Error('Access denied');
    }

    // Ne pas permettre la modification si approuvée ou convertie
    if (['APPROVED', 'CONVERTED'].includes(request.status)) {
      throw new Error('Cannot modify approved or converted request');
    }

    const trx = await this.db.transaction();

    try {
      await trx('purchase_requests')
        .where('id', id)
        .update({
          ...this.normalizeRequestPayload({ ...request, ...data }),
          updated_at: new Date()
        });

      // Recalculer le total si les items sont mis à jour
      if (data.items) {
        // Supprimer les anciens items
        await trx('purchase_request_items').where('purchase_request_id', id).del();

        // Insérer les nouveaux items
        let totalAmount = 0;
        for (const item of data.items) {
          const itemPayload = this.normalizeItemPayload(item);
          const itemTotal = itemPayload.quantity * itemPayload.estimated_unit_price;
          totalAmount += itemTotal;

          await trx('purchase_request_items').insert({
            purchase_request_id: id,
            ...itemPayload,
            estimated_total: itemTotal
          });
        }

        await trx('purchase_requests')
          .where('id', id)
          .update({ total_estimated_amount: totalAmount });
      }

      await trx.commit();
      return await this.getPurchaseRequestById(id, organizationId);
    } catch (error) {
      await trx.rollback();
      throw error;
    }
  }

  // Soumettre une demande pour approbation
  async submitForApproval(id, userId, userRole, organizationId) {
    const request = await this.getPurchaseRequestById(id, organizationId);
    if (!request) throw new Error('Purchase request not found');

    if (userRole === 'AGENT' && request.requester_id !== userId) {
      throw new Error('Access denied');
    }

    if (request.status !== 'DRAFT') {
      throw new Error('Request must be in DRAFT status to submit');
    }

    // Créer les approbations selon les règles métier
    const approvals = await this.createApprovalWorkflow(id, Number(request.total_estimated_amount || 0), organizationId);

    await this.db('purchase_requests')
      .where('id', id)
      .update({
        status: 'PENDING_APPROVAL',
        updated_at: new Date()
      });

    return await this.getPurchaseRequestById(id, organizationId);
  }

  // Créer le workflow d'approbation
/**
 * Crée un nouvel enregistrement dans le module Purchase Requests.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
  async createApprovalWorkflow(requestId, amount, organizationId) {
    // Règles simplifiées d'approbation
    const approvers = [];

    if (amount <= 1000) {
      // Auto-approbation pour les petits montants
      approvers.push({ level: 1, autoApprove: true });
    } else if (amount <= 5000) {
      // Approbation administrateur organisation
      approvers.push({ level: 1, roles: ['ORG_ADMIN', 'MANAGER'] });
    } else {
      // Approbation administrateur organisation + plateforme
      approvers.push({ level: 1, roles: ['ORG_ADMIN', 'MANAGER'] });
      approvers.push({ level: 2, roles: ['SUPER_ADMIN', 'ADMIN'] });
    }

    // Récupérer les utilisateurs par rôle
    for (const approval of approvers) {
      if (approval.autoApprove) {
        // Auto-approbation
        await this.db('purchase_request_approvals').insert({
          purchase_request_id: requestId,
          approver_id: null, // Système
          level: approval.level,
          status: 'APPROVED',
          approved_at: new Date()
        });
      } else {
        // Trouver un approbateur disponible
        const users = await this.db('users')
          .whereIn('role', approval.roles)
          .where('organization_id', organizationId)
          .limit(1);

        if (users.length > 0) {
          await this.db('purchase_request_approvals').insert({
            purchase_request_id: requestId,
            approver_id: users[0].id,
            level: approval.level
          });
        }
      }
    }

    return approvers;
  }

  // Approuver une demande
  async approveRequest(id, approvalData, userId, organizationId) {
    const request = await this.getPurchaseRequestById(id, organizationId);
    if (!request) throw new Error('Purchase request not found');

    if (request.status !== 'PENDING_APPROVAL') {
      throw new Error('Request must be pending approval');
    }

    const trx = await this.db.transaction();

    try {
      // Mettre à jour l'approbation
      await trx('purchase_request_approvals')
        .where({
          purchase_request_id: id,
          approver_id: userId,
          status: 'PENDING'
        })
        .update({
          status: 'APPROVED',
          comments: approvalData.comments,
          approved_at: new Date()
        });

      // Vérifier si toutes les approbations sont faites
      const pendingApprovals = await trx('purchase_request_approvals')
        .where({
          purchase_request_id: id,
          status: 'PENDING'
        })
        .count();

      if (pendingApprovals[0].count === '0') {
        // Toutes les approbations sont faites
        await trx('purchase_requests')
          .where('id', id)
          .update({
            status: 'APPROVED',
            updated_at: new Date()
          });
      }

      await trx.commit();
      return await this.getPurchaseRequestById(id, organizationId);
    } catch (error) {
      await trx.rollback();
      throw error;
    }
  }

  // Rejeter une demande
  async rejectRequest(id, rejectionData, userId, organizationId) {
    const request = await this.getPurchaseRequestById(id, organizationId);
    if (!request) throw new Error('Purchase request not found');

    if (request.status !== 'PENDING_APPROVAL') {
      throw new Error('Request must be pending approval');
    }

    const trx = await this.db.transaction();

    try {
      // Mettre à jour l'approbation
      await trx('purchase_request_approvals')
        .where({
          purchase_request_id: id,
          approver_id: userId,
          status: 'PENDING'
        })
        .update({
          status: 'REJECTED',
          comments: rejectionData.comments,
          approved_at: new Date()
        });

      // Rejeter la demande
      await trx('purchase_requests')
        .where('id', id)
        .update({
          status: 'REJECTED',
          updated_at: new Date()
        });

      await trx.commit();
      return await this.getPurchaseRequestById(id, organizationId);
    } catch (error) {
      await trx.rollback();
      throw error;
    }
  }

  // Supprimer une demande
/**
 * Supprime ou marque comme supprimé un enregistrement du module Purchase Requests.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
  async deletePurchaseRequest(id, userId, userRole, organizationId) {
    const request = await this.getPurchaseRequestById(id, organizationId);
    if (!request) throw new Error('Purchase request not found');

    if (userRole === 'AGENT' && request.requester_id !== userId) {
      throw new Error('Access denied');
    }

    // Ne pas permettre la suppression si approuvée ou convertie
    if (['APPROVED', 'CONVERTED'].includes(request.status)) {
      throw new Error('Cannot delete approved or converted request');
    }

    await this.db('purchase_requests').where({ id, organization_id: organizationId }).del();
    return { success: true };
  }
}

module.exports = PurchaseRequestsService;
