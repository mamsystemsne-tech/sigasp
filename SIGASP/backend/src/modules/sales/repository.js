/**
 * Sales repository layer.
 *
 * Ce module encapsule la persistance des données Sales.
 * Il expose des méthodes CRUD tenant-aware et application-scoped.
 * Les méthodes renvoient des DTOs platifiés et typés pour le service.
 */
function buildSalesRepository(db) {
  /**
   * Propriétés tenant pour l'insertion multi-tenant.
   */
  function tenantColumns(payload) {
    return payload && payload.tenantId ? { tenant_id: payload.tenantId } : {};
  }

  return {
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listCustomerGroups(organizationId, executor = db) {
      return executor('customer_groups')
        .select('id', 'code', 'name', 'description', 'created_at as createdAt', 'updated_at as updatedAt')
        .where({ organization_id: organizationId })
        .whereNull('deleted_at')
        .orderBy('name', 'asc');
    },

/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findCustomerGroupById(id, organizationId, executor = db) {
      return this.listCustomerGroups(organizationId, executor).where('id', id).first();
    },

    // Customer group persistence methods
    // Customer group persistence methods
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findCustomerGroupByCode(code, organizationId, executor = db) {
      return executor('customer_groups')
        .where({ code, organization_id: organizationId })
        .whereNull('deleted_at')
        .first();
    },

/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    createCustomerGroup(payload, executor = db) {
      return executor('customer_groups')
        .insert({
          code: payload.code,
          name: payload.name,
          description: payload.description || null,
          organization_id: payload.organizationId,
          created_by: payload.createdBy,
          updated_by: payload.createdBy,
          ...tenantColumns(payload)
        })
        .returning('id')
        .then(([row]) => this.findCustomerGroupById(row.id, payload.organizationId, executor));
    },

/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    updateCustomerGroup(id, organizationId, payload, executor = db) {
      return executor('customer_groups')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          ...(payload.code !== undefined ? { code: payload.code } : {}),
          ...(payload.name !== undefined ? { name: payload.name } : {}),
          ...(payload.description !== undefined ? { description: payload.description } : {}),
          updated_by: payload.updatedBy,
          updated_at: executor.fn.now()
        })
        .then(() => this.findCustomerGroupById(id, organizationId, executor));
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    removeCustomerGroup(id, organizationId, payload, executor = db) {
      return executor('customer_groups')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          deleted_at: executor.fn.now(),
          updated_by: payload.updatedBy,
          updated_at: executor.fn.now()
        });
    },

/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listCustomers(organizationId, executor = db) {
      return executor('customers as c')
        .select(
          'c.id',
          'c.code',
          'c.name',
          'c.type',
          'c.status',
          'c.email',
          'c.phone',
          'c.address',
          'c.customer_group_id as customerGroupId',
          'g.name as customerGroupName',
          'c.created_at as createdAt',
          'c.updated_at as updatedAt'
        )
        .leftJoin('customer_groups as g', 'c.customer_group_id', 'g.id')
        .where('c.organization_id', organizationId)
        .whereNull('c.deleted_at')
        .orderBy('c.name', 'asc');
    },

/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findCustomerById(id, organizationId, executor = db) {
      return this.listCustomers(organizationId, executor).where('c.id', id).first();
    },

    // Customer persistence methods
    // Customer persistence methods
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findCustomerByCode(code, organizationId, executor = db) {
      return executor('customers')
        .where({ code, organization_id: organizationId })
        .whereNull('deleted_at')
        .first();
    },

/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    createCustomer(payload, executor = db) {
      return executor('customers')
        .insert({
          customer_group_id: payload.customerGroupId || null,
          code: payload.code,
          name: payload.name,
          type: payload.type || 'ORGANIZATION',
          status: payload.status || 'PROSPECT',
          email: payload.email || null,
          phone: payload.phone || null,
          address: payload.address || null,
          organization_id: payload.organizationId,
          created_by: payload.createdBy,
          updated_by: payload.createdBy,
          ...tenantColumns(payload)
        })
        .returning('id')
        .then(([row]) => this.findCustomerById(row.id, payload.organizationId, executor));
    },

/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    updateCustomer(id, organizationId, payload, executor = db) {
      return executor('customers')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          ...(payload.customerGroupId !== undefined ? { customer_group_id: payload.customerGroupId } : {}),
          ...(payload.code !== undefined ? { code: payload.code } : {}),
          ...(payload.name !== undefined ? { name: payload.name } : {}),
          ...(payload.type !== undefined ? { type: payload.type } : {}),
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          ...(payload.email !== undefined ? { email: payload.email } : {}),
          ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
          ...(payload.address !== undefined ? { address: payload.address } : {}),
          updated_by: payload.updatedBy,
          updated_at: executor.fn.now()
        })
        .then(() => this.findCustomerById(id, organizationId, executor));
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    removeCustomer(id, organizationId, payload, executor = db) {
      return executor('customers')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          deleted_at: executor.fn.now(),
          updated_by: payload.updatedBy,
          updated_at: executor.fn.now()
        });
    },

/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listCustomerContacts(organizationId, executor = db) {
      return executor('customer_contacts as cc')
        .select(
          'cc.id',
          'cc.customer_id as customerId',
          'c.name as customerName',
          'cc.name',
          'cc.email',
          'cc.phone',
          'cc.role',
          'cc.is_primary as isPrimary',
          'cc.created_at as createdAt',
          'cc.updated_at as updatedAt'
        )
        .leftJoin('customers as c', 'cc.customer_id', 'c.id')
        .where('cc.organization_id', organizationId)
        .whereNull('cc.deleted_at')
        .orderBy('cc.name', 'asc');
    },

    // Customer contact persistence methods
    // Customer contact persistence methods
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findCustomerContactById(id, organizationId, executor = db) {
      return this.listCustomerContacts(organizationId, executor).where('cc.id', id).first();
    },

/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    createCustomerContact(payload, executor = db) {
      return executor('customer_contacts')
        .insert({
          customer_id: payload.customerId,
          name: payload.name,
          email: payload.email || null,
          phone: payload.phone || null,
          role: payload.role || null,
          is_primary: payload.isPrimary || false,
          organization_id: payload.organizationId,
          created_by: payload.createdBy,
          updated_by: payload.createdBy,
          ...tenantColumns(payload)
        })
        .returning('id')
        .then(([row]) => this.findCustomerContactById(row.id, payload.organizationId, executor));
    },

/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    updateCustomerContact(id, organizationId, payload, executor = db) {
      return executor('customer_contacts')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          ...(payload.name !== undefined ? { name: payload.name } : {}),
          ...(payload.email !== undefined ? { email: payload.email } : {}),
          ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
          ...(payload.role !== undefined ? { role: payload.role } : {}),
          ...(payload.isPrimary !== undefined ? { is_primary: payload.isPrimary } : {}),
          updated_by: payload.updatedBy,
          updated_at: executor.fn.now()
        })
        .then(() => this.findCustomerContactById(id, organizationId, executor));
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    removeCustomerContact(id, organizationId, payload, executor = db) {
      return executor('customer_contacts')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          deleted_at: executor.fn.now(),
          updated_by: payload.updatedBy,
          updated_at: executor.fn.now()
        });
    },

    // Payment term helper method
    // Payment term helper methods
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findPaymentTermById(id, organizationId, executor = db) {
      return executor('payment_terms')
        .where({ id, organization_id: organizationId })
        .first();
    },

/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listPriceLists(organizationId, executor = db) {
      return executor('price_lists')
        .select('id', 'code', 'name', 'currency', 'valid_from as validFrom', 'valid_to as validTo', 'status', 'created_at as createdAt', 'updated_at as updatedAt')
        .where({ organization_id: organizationId })
        .whereNull('deleted_at')
        .orderBy('name', 'asc');
    },

/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findPriceListById(id, organizationId, executor = db) {
      return this.listPriceLists(organizationId, executor).where('id', id).first();
    },

    // Price list persistence methods
    // Price list persistence methods
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findPriceListByCode(code, organizationId, executor = db) {
      return executor('price_lists')
        .where({ code, organization_id: organizationId })
        .whereNull('deleted_at')
        .first();
    },

/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    createPriceList(payload, executor = db) {
      return executor('price_lists')
        .insert({
          code: payload.code,
          name: payload.name,
          currency: payload.currency || 'USD',
          valid_from: payload.validFrom || null,
          valid_to: payload.validTo || null,
          status: payload.status || 'ACTIVE',
          organization_id: payload.organizationId,
          created_by: payload.createdBy,
          updated_by: payload.createdBy,
          ...tenantColumns(payload)
        })
        .returning('id')
        .then(([row]) => this.findPriceListById(row.id, payload.organizationId, executor));
    },

/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    updatePriceList(id, organizationId, payload, executor = db) {
      return executor('price_lists')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          ...(payload.code !== undefined ? { code: payload.code } : {}),
          ...(payload.name !== undefined ? { name: payload.name } : {}),
          ...(payload.currency !== undefined ? { currency: payload.currency } : {}),
          ...(payload.validFrom !== undefined ? { valid_from: payload.validFrom } : {}),
          ...(payload.validTo !== undefined ? { valid_to: payload.validTo } : {}),
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          updated_by: payload.updatedBy,
          updated_at: executor.fn.now()
        })
        .then(() => this.findPriceListById(id, organizationId, executor));
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    removePriceList(id, organizationId, payload, executor = db) {
      return executor('price_lists')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          deleted_at: executor.fn.now(),
          updated_by: payload.updatedBy,
          updated_at: executor.fn.now()
        });
    },

/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listSalesQuotations(organizationId, executor = db) {
      return executor('sales_quotations as sq')
        .select(
          'sq.id',
          'sq.reference',
          'sq.quotation_date as quotationDate',
          'sq.valid_until as validUntil',
          'sq.status',
          'sq.total_amount as totalAmount',
          'sq.currency',
          'c.id as customerId',
          'c.name as customerName',
          'sq.created_at as createdAt',
          'sq.updated_at as updatedAt'
        )
        .leftJoin('customers as c', 'sq.customer_id', 'c.id')
        .where('sq.organization_id', organizationId)
        .whereNull('sq.deleted_at')
        .orderBy('sq.quotation_date', 'desc');
    },

/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findSalesQuotationById(id, organizationId, executor = db) {
      return executor('sales_quotations as sq')
        .select(
          'sq.id',
          'sq.customer_id as customerId',
          'sq.reference',
          'sq.quotation_date as quotationDate',
          'sq.valid_until as validUntil',
          'sq.status',
          'sq.total_amount as totalAmount',
          'sq.currency',
          'sq.notes',
          'c.name as customerName',
          'c.code as customerCode',
          'sq.created_at as createdAt',
          'sq.updated_at as updatedAt'
        )
        .leftJoin('customers as c', 'sq.customer_id', 'c.id')
        .where('sq.organization_id', organizationId)
        .where('sq.id', id)
        .whereNull('sq.deleted_at')
        .first()
        .then(async (quotation) => {
          if (!quotation) {
            return null;
          }

          const lines = await executor('sales_quotation_lines as l')
            .leftJoin('products as p', 'l.product_id', 'p.id')
            .select(
              'l.id',
              'l.product_id as productId',
              'p.sku as productSku',
              'p.name as productName',
              'l.quantity',
              'l.unit_price as unitPrice',
              'l.line_total as lineTotal'
            )
            .where('l.quotation_id', id)
            .andWhere('l.organization_id', organizationId)
            .orderBy('l.id', 'asc');

          return { ...quotation, items: lines };
        });
    },

    // Sales quotation persistence methods
    // Sales quotation persistence methods
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findSalesQuotationByReference(reference, organizationId, executor = db) {
      return executor('sales_quotations')
        .where({ reference, organization_id: organizationId })
        .whereNull('deleted_at')
        .first();
    },

/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createSalesQuotation(payload, executor = db) {
      const [quotation] = await executor('sales_quotations')
        .insert({
          customer_id: payload.customerId,
          reference: payload.reference,
          quotation_date: payload.quotationDate,
          valid_until: payload.validUntil || null,
          status: payload.status || 'DRAFT',
          total_amount: payload.totalAmount,
          currency: payload.currency || 'USD',
          notes: payload.notes || null,
          organization_id: payload.organizationId,
          created_by: payload.createdBy,
          updated_by: payload.createdBy,
          ...tenantColumns(payload)
        })
        .returning('id');

      if (payload.items.length) {
        await executor('sales_quotation_lines').insert(
          payload.items.map((item) => ({
            quotation_id: quotation.id,
            organization_id: payload.organizationId,
            ...tenantColumns(payload),
            product_id: item.productId,
            quantity: item.quantity,
            unit_price: item.unitPrice,
            line_total: item.lineTotal
          }))
        );
      }

      return this.findSalesQuotationById(quotation.id, payload.organizationId, executor);
    },

/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async updateSalesQuotation(id, organizationId, payload, executor = db) {
      await executor('sales_quotations')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          ...(payload.customerId !== undefined ? { customer_id: payload.customerId } : {}),
          ...(payload.reference !== undefined ? { reference: payload.reference } : {}),
          ...(payload.quotationDate !== undefined ? { quotation_date: payload.quotationDate } : {}),
          ...(payload.validUntil !== undefined ? { valid_until: payload.validUntil } : {}),
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          ...(payload.totalAmount !== undefined ? { total_amount: payload.totalAmount } : {}),
          ...(payload.currency !== undefined ? { currency: payload.currency } : {}),
          ...(payload.notes !== undefined ? { notes: payload.notes } : {}),
          updated_at: executor.fn.now()
        });

      if (payload.items !== undefined) {
        await executor('sales_quotation_lines')
          .where({ quotation_id: id, organization_id: organizationId })
          .del();

        if (payload.items.length) {
          await executor('sales_quotation_lines').insert(
            payload.items.map((item) => ({
              quotation_id: id,
              organization_id: organizationId,
              ...tenantColumns(payload),
              product_id: item.productId,
              quantity: item.quantity,
              unit_price: item.unitPrice,
              line_total: item.lineTotal
            }))
          );
        }
      }

      return this.findSalesQuotationById(id, organizationId, executor);
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    removeSalesQuotation(id, organizationId, payload, executor = db) {
      return executor('sales_quotations')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          deleted_at: executor.fn.now(),
          updated_by: payload.updatedBy,
          updated_at: executor.fn.now()
        });
    },

/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listSalesOrders(organizationId, executor = db) {
      return executor('sales_orders as so')
        .select(
          'so.id',
          'so.reference',
          'so.order_date as orderDate',
          'so.status',
          'so.total_amount as totalAmount',
          'so.currency',
          'c.id as customerId',
          'c.name as customerName',
          'so.created_at as createdAt',
          'so.updated_at as updatedAt'
        )
        .leftJoin('customers as c', 'so.customer_id', 'c.id')
        .where('so.organization_id', organizationId)
        .whereNull('so.deleted_at')
        .orderBy('so.order_date', 'desc');
    },

/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findSalesOrderById(id, organizationId, executor = db) {
      return executor('sales_orders as so')
        .select(
          'so.id',
          'so.customer_id as customerId',
          'so.quotation_id as quotationId',
          'so.reference',
          'so.order_date as orderDate',
          'so.status',
          'so.total_amount as totalAmount',
          'so.currency',
          'c.name as customerName',
          'c.code as customerCode',
          'so.created_at as createdAt',
          'so.updated_at as updatedAt'
        )
        .leftJoin('customers as c', 'so.customer_id', 'c.id')
        .where('so.organization_id', organizationId)
        .where('so.id', id)
        .whereNull('so.deleted_at')
        .first()
        .then(async (order) => {
          if (!order) return null;

          const lines = await executor('sales_order_lines as l')
            .leftJoin('products as p', 'l.product_id', 'p.id')
            .select(
              'l.id',
              'l.product_id as productId',
              'p.sku as productSku',
              'p.name as productName',
              'l.quantity',
              'l.reserved_quantity as reservedQuantity',
              'l.delivered_quantity as deliveredQuantity',
              'l.unit_price as unitPrice',
              'l.line_total as lineTotal'
            )
            .where('l.sales_order_id', id)
            .andWhere('l.organization_id', organizationId)
            .orderBy('l.id', 'asc');

          return { ...order, items: lines };
        });
    },

/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findSalesOrderByReference(reference, organizationId, executor = db) {
      return executor('sales_orders')
        .where({ reference, organization_id: organizationId })
        .whereNull('deleted_at')
        .first();
    },

    // Sales order persistence methods
    // Sales order persistence methods
/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createSalesOrder(payload, executor = db) {
      const [order] = await executor('sales_orders')
        .insert({
          customer_id: payload.customerId,
          quotation_id: payload.quotationId || null,
          reference: payload.reference,
          order_date: payload.orderDate,
          status: payload.status || 'DRAFT',
          total_amount: payload.totalAmount,
          currency: payload.currency || 'USD',
          organization_id: payload.organizationId,
          created_by: payload.createdBy,
          updated_by: payload.createdBy,
          ...tenantColumns(payload)
        })
        .returning('id');

      if (payload.items.length) {
        await executor('sales_order_lines').insert(
          payload.items.map((item) => ({
            sales_order_id: order.id,
            organization_id: payload.organizationId,
            ...tenantColumns(payload),
            product_id: item.productId,
            quantity: item.quantity,
            reserved_quantity: 0,
            delivered_quantity: 0,
            unit_price: item.unitPrice,
            line_total: item.lineTotal
          }))
        );
      }

      return this.findSalesOrderById(order.id, payload.organizationId, executor);
    },

/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async updateSalesOrder(id, organizationId, payload, executor = db) {
      await executor('sales_orders')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          ...(payload.customerId !== undefined ? { customer_id: payload.customerId } : {}),
          ...(payload.quotationId !== undefined ? { quotation_id: payload.quotationId } : {}),
          ...(payload.reference !== undefined ? { reference: payload.reference } : {}),
          ...(payload.orderDate !== undefined ? { order_date: payload.orderDate } : {}),
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          ...(payload.totalAmount !== undefined ? { total_amount: payload.totalAmount } : {}),
          ...(payload.currency !== undefined ? { currency: payload.currency } : {}),
          updated_at: executor.fn.now()
        });

      if (payload.items !== undefined) {
        await executor('sales_order_lines')
          .where({ sales_order_id: id, organization_id: organizationId })
          .del();

        if (payload.items.length) {
          await executor('sales_order_lines').insert(
            payload.items.map((item) => ({
              sales_order_id: id,
              organization_id: organizationId,
              ...tenantColumns(payload),
              product_id: item.productId,
              quantity: item.quantity,
              reserved_quantity: item.reservedQuantity || 0,
              delivered_quantity: item.deliveredQuantity || 0,
              unit_price: item.unitPrice,
              line_total: item.lineTotal
            }))
          );
        }
      }

      return this.findSalesOrderById(id, organizationId, executor);
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    removeSalesOrder(id, organizationId, payload, executor = db) {
      return executor('sales_orders')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          deleted_at: executor.fn.now(),
          updated_by: payload.updatedBy,
          updated_at: executor.fn.now()
        });
    },

/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listSalesDeliveries(organizationId, executor = db) {
      return executor('sales_deliveries as sd')
        .select(
          'sd.id',
          'sd.reference',
          'sd.delivery_date as deliveryDate',
          'sd.status',
          'sd.created_at as createdAt',
          'sd.updated_at as updatedAt',
          'so.id as salesOrderId',
          'so.reference as orderReference'
        )
        .leftJoin('sales_orders as so', 'sd.sales_order_id', 'so.id')
        .where('sd.organization_id', organizationId)
        .whereNull('sd.deleted_at')
        .orderBy('sd.delivery_date', 'desc');
    },

    // Sales delivery persistence methods
    // Sales delivery persistence methods
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findSalesDeliveryById(id, organizationId, executor = db) {
      return executor('sales_deliveries as sd')
        .select(
          'sd.id',
          'sd.sales_order_id as salesOrderId',
          'sd.warehouse_id as warehouseId',
          'sd.reference',
          'sd.delivery_date as deliveryDate',
          'sd.status',
          'sd.created_at as createdAt',
          'sd.updated_at as updatedAt',
          'so.reference as orderReference'
        )
        .leftJoin('sales_orders as so', 'sd.sales_order_id', 'so.id')
        .where('sd.organization_id', organizationId)
        .where('sd.id', id)
        .whereNull('sd.deleted_at')
        .first()
        .then(async (delivery) => {
          if (!delivery) return null;

          const lines = await executor('sales_delivery_lines as l')
            .leftJoin('products as p', 'l.product_id', 'p.id')
            .select(
              'l.id',
              'l.product_id as productId',
              'p.sku as productSku',
              'p.name as productName',
              'l.lot_id as lotId',
              'l.quantity'
            )
            .where('l.delivery_id', id)
            .andWhere('l.organization_id', organizationId)
            .orderBy('l.id', 'asc');

          return { ...delivery, items: lines };
        });
    },

/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createSalesDelivery(payload, executor = db) {
      const [delivery] = await executor('sales_deliveries')
        .insert({
          sales_order_id: payload.salesOrderId,
          warehouse_id: payload.warehouseId || null,
          reference: payload.reference,
          delivery_date: payload.deliveryDate || null,
          status: payload.status || 'PREPARING',
          organization_id: payload.organizationId,
          created_by: payload.createdBy,
          updated_by: payload.createdBy,
          ...tenantColumns(payload)
        })
        .returning('id');

      if (payload.items.length) {
        await executor('sales_delivery_lines').insert(
          payload.items.map((item) => ({
            delivery_id: delivery.id,
            organization_id: payload.organizationId,
            ...tenantColumns(payload),
            product_id: item.productId,
            lot_id: item.lotId || null,
            quantity: item.quantity
          }))
        );
      }

      return this.findSalesDeliveryById(delivery.id, payload.organizationId, executor);
    },

/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async updateSalesDelivery(id, organizationId, payload, executor = db) {
      await executor('sales_deliveries')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          ...(payload.salesOrderId !== undefined ? { sales_order_id: payload.salesOrderId } : {}),
          ...(payload.warehouseId !== undefined ? { warehouse_id: payload.warehouseId } : {}),
          ...(payload.reference !== undefined ? { reference: payload.reference } : {}),
          ...(payload.deliveryDate !== undefined ? { delivery_date: payload.deliveryDate } : {}),
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          updated_at: executor.fn.now()
        });

      if (payload.items !== undefined) {
        await executor('sales_delivery_lines')
          .where({ delivery_id: id, organization_id: organizationId })
          .del();

        if (payload.items.length) {
          await executor('sales_delivery_lines').insert(
            payload.items.map((item) => ({
              delivery_id: id,
              organization_id: organizationId,
              ...tenantColumns(payload),
              product_id: item.productId,
              lot_id: item.lotId || null,
              quantity: item.quantity
            }))
          );
        }
      }

      return this.findSalesDeliveryById(id, organizationId, executor);
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    removeSalesDelivery(id, organizationId, payload, executor = db) {
      return executor('sales_deliveries')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          deleted_at: executor.fn.now(),
          updated_by: payload.updatedBy,
          updated_at: executor.fn.now()
        });
    },

/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listSalesReturns(organizationId, executor = db) {
      return executor('sales_returns as sr')
        .select(
          'sr.id',
          'sr.reference',
          'sr.return_date as returnDate',
          'sr.status',
          'sr.reason',
          'c.id as customerId',
          'c.name as customerName',
          'sr.created_at as createdAt',
          'sr.updated_at as updatedAt'
        )
        .leftJoin('customers as c', 'sr.customer_id', 'c.id')
        .where('sr.organization_id', organizationId)
        .whereNull('sr.deleted_at')
        .orderBy('sr.return_date', 'desc');
    },

    // Sales return persistence methods
    // Sales return persistence methods
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findSalesReturnById(id, organizationId, executor = db) {
      return executor('sales_returns as sr')
        .select(
          'sr.id',
          'sr.customer_id as customerId',
          'sr.sales_order_id as salesOrderId',
          'sr.reference',
          'sr.return_date as returnDate',
          'sr.status',
          'sr.reason',
          'c.name as customerName',
          'c.code as customerCode',
          'sr.created_at as createdAt',
          'sr.updated_at as updatedAt'
        )
        .leftJoin('customers as c', 'sr.customer_id', 'c.id')
        .where('sr.organization_id', organizationId)
        .where('sr.id', id)
        .whereNull('sr.deleted_at')
        .first()
        .then(async (returnRecord) => {
          if (!returnRecord) return null;

          const lines = await executor('sales_return_lines as l')
            .leftJoin('products as p', 'l.product_id', 'p.id')
            .select(
              'l.id',
              'l.product_id as productId',
              'p.sku as productSku',
              'p.name as productName',
              'l.quantity'
            )
            .where('l.return_id', id)
            .andWhere('l.organization_id', organizationId)
            .orderBy('l.id', 'asc');

          return { ...returnRecord, items: lines };
        });
    },

/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createSalesReturn(payload, executor = db) {
      const [returnRecord] = await executor('sales_returns')
        .insert({
          customer_id: payload.customerId,
          sales_order_id: payload.salesOrderId || null,
          reference: payload.reference,
          return_date: payload.returnDate,
          status: payload.status || 'DRAFT',
          reason: payload.reason || null,
          organization_id: payload.organizationId,
          created_by: payload.createdBy,
          updated_by: payload.createdBy,
          ...tenantColumns(payload)
        })
        .returning('id');

      if (payload.items.length) {
        await executor('sales_return_lines').insert(
          payload.items.map((item) => ({
            return_id: returnRecord.id,
            organization_id: payload.organizationId,
            ...tenantColumns(payload),
            product_id: item.productId,
            quantity: item.quantity
          }))
        );
      }

      return this.findSalesReturnById(returnRecord.id, payload.organizationId, executor);
    },

/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async updateSalesReturn(id, organizationId, payload, executor = db) {
      await executor('sales_returns')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          ...(payload.customerId !== undefined ? { customer_id: payload.customerId } : {}),
          ...(payload.salesOrderId !== undefined ? { sales_order_id: payload.salesOrderId } : {}),
          ...(payload.reference !== undefined ? { reference: payload.reference } : {}),
          ...(payload.returnDate !== undefined ? { return_date: payload.returnDate } : {}),
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          ...(payload.reason !== undefined ? { reason: payload.reason } : {}),
          updated_at: executor.fn.now()
        });

      if (payload.items !== undefined) {
        await executor('sales_return_lines')
          .where({ return_id: id, organization_id: organizationId })
          .del();

        if (payload.items.length) {
          await executor('sales_return_lines').insert(
            payload.items.map((item) => ({
              return_id: id,
              organization_id: organizationId,
              ...tenantColumns(payload),
              product_id: item.productId,
              quantity: item.quantity
            }))
          );
        }
      }

      return this.findSalesReturnById(id, organizationId, executor);
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    removeSalesReturn(id, organizationId, payload, executor = db) {
      return executor('sales_returns')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          deleted_at: executor.fn.now(),
          updated_by: payload.updatedBy,
          updated_at: executor.fn.now()
        });
    },

/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listSalesInvoices(organizationId, executor = db) {
      return executor('sales_invoices as si')
        .select(
          'si.id',
          'si.reference',
          'si.invoice_date as invoiceDate',
          'si.due_date as dueDate',
          'si.status',
          'si.total_amount as totalAmount',
          'si.currency',
          'c.id as customerId',
          'c.name as customerName',
          'si.created_at as createdAt',
          'si.updated_at as updatedAt'
        )
        .leftJoin('customers as c', 'si.customer_id', 'c.id')
        .where('si.organization_id', organizationId)
        .whereNull('si.deleted_at')
        .orderBy('si.invoice_date', 'desc');
    },

/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findSalesInvoiceById(id, organizationId, executor = db) {
      return executor('sales_invoices as si')
        .select(
          'si.id',
          'si.customer_id as customerId',
          'si.sales_order_id as salesOrderId',
          'si.payment_term_id as paymentTermId',
          'si.reference',
          'si.invoice_date as invoiceDate',
          'si.due_date as dueDate',
          'si.status',
          'si.total_amount as totalAmount',
          'si.currency',
          'si.notes',
          'c.name as customerName',
          'c.code as customerCode',
          'pt.code as paymentTermCode',
          'pt.name as paymentTermName',
          'si.created_at as createdAt',
          'si.updated_at as updatedAt'
        )
        .leftJoin('customers as c', 'si.customer_id', 'c.id')
        .leftJoin('payment_terms as pt', 'si.payment_term_id', 'pt.id')
        .where('si.organization_id', organizationId)
        .where('si.id', id)
        .whereNull('si.deleted_at')
        .first();
    },

    // Sales invoice persistence methods
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findSalesInvoiceByReference(reference, organizationId, executor = db) {
      return executor('sales_invoices')
        .where({ reference, organization_id: organizationId })
        .whereNull('deleted_at')
        .first();
    },

/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createSalesInvoice(payload, executor = db) {
      const [invoice] = await executor('sales_invoices')
        .insert({
          customer_id: payload.customerId,
          sales_order_id: payload.salesOrderId || null,
          payment_term_id: payload.paymentTermId || null,
          reference: payload.reference,
          invoice_date: payload.invoiceDate,
          due_date: payload.dueDate || null,
          status: payload.status || 'DRAFT',
          total_amount: payload.totalAmount,
          currency: payload.currency || 'USD',
          notes: payload.notes || null,
          organization_id: payload.organizationId,
          created_by: payload.createdBy,
          updated_by: payload.createdBy,
          ...tenantColumns(payload)
        })
        .returning('id');

      return this.findSalesInvoiceById(invoice.id, payload.organizationId, executor);
    },

/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async updateSalesInvoice(id, organizationId, payload, executor = db) {
      await executor('sales_invoices')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          ...(payload.customerId !== undefined ? { customer_id: payload.customerId } : {}),
          ...(payload.salesOrderId !== undefined ? { sales_order_id: payload.salesOrderId } : {}),
          ...(payload.paymentTermId !== undefined ? { payment_term_id: payload.paymentTermId } : {}),
          ...(payload.reference !== undefined ? { reference: payload.reference } : {}),
          ...(payload.invoiceDate !== undefined ? { invoice_date: payload.invoiceDate } : {}),
          ...(payload.dueDate !== undefined ? { due_date: payload.dueDate } : {}),
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          ...(payload.totalAmount !== undefined ? { total_amount: payload.totalAmount } : {}),
          ...(payload.currency !== undefined ? { currency: payload.currency } : {}),
          ...(payload.notes !== undefined ? { notes: payload.notes } : {}),
          updated_at: executor.fn.now()
        });

      return this.findSalesInvoiceById(id, organizationId, executor);
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    removeSalesInvoice(id, organizationId, payload, executor = db) {
      return executor('sales_invoices')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          deleted_at: executor.fn.now(),
          updated_by: payload.updatedBy,
          updated_at: executor.fn.now()
        });
    },

/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listSalesCreditNotes(organizationId, executor = db) {
      return executor('sales_credit_notes as scn')
        .select(
          'scn.id',
          'scn.reference',
          'scn.credit_note_date as creditNoteDate',
          'scn.status',
          'scn.amount',
          'scn.reason',
          'c.id as customerId',
          'c.name as customerName',
          'scn.created_at as createdAt',
          'scn.updated_at as updatedAt'
        )
        .leftJoin('customers as c', 'scn.customer_id', 'c.id')
        .where('scn.organization_id', organizationId)
        .whereNull('scn.deleted_at')
        .orderBy('scn.credit_note_date', 'desc');
    },

/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findSalesCreditNoteById(id, organizationId, executor = db) {
      return executor('sales_credit_notes as scn')
        .select(
          'scn.id',
          'scn.customer_id as customerId',
          'scn.sales_invoice_id as salesInvoiceId',
          'scn.reference',
          'scn.credit_note_date as creditNoteDate',
          'scn.status',
          'scn.amount',
          'scn.reason',
          'c.name as customerName',
          'c.code as customerCode',
          'scn.created_at as createdAt',
          'scn.updated_at as updatedAt'
        )
        .leftJoin('customers as c', 'scn.customer_id', 'c.id')
        .where('scn.organization_id', organizationId)
        .where('scn.id', id)
        .whereNull('scn.deleted_at')
        .first();
    },

/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Sales par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findSalesCreditNoteByReference(reference, organizationId, executor = db) {
      return executor('sales_credit_notes as scn')
        .select(
          'scn.id',
          'scn.customer_id as customerId',
          'scn.sales_invoice_id as salesInvoiceId',
          'scn.reference',
          'scn.credit_note_date as creditNoteDate',
          'scn.status',
          'scn.amount',
          'scn.reason',
          'c.name as customerName',
          'c.code as customerCode',
          'scn.created_at as createdAt',
          'scn.updated_at as updatedAt'
        )
        .leftJoin('customers as c', 'scn.customer_id', 'c.id')
        .where('scn.organization_id', organizationId)
        .where('scn.reference', reference)
        .whereNull('scn.deleted_at')
        .first();
    },

    // Sales credit note persistence methods
/**
 * Crée un nouvel enregistrement dans le module Sales.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createSalesCreditNote(payload, executor = db) {
      const [creditNote] = await executor('sales_credit_notes')
        .insert({
          customer_id: payload.customerId,
          sales_invoice_id: payload.salesInvoiceId || null,
          reference: payload.reference,
          credit_note_date: payload.creditNoteDate,
          amount: payload.amount,
          status: payload.status || 'DRAFT',
          reason: payload.reason || null,
          organization_id: payload.organizationId,
          created_by: payload.createdBy,
          updated_by: payload.createdBy,
          ...tenantColumns(payload)
        })
        .returning('id');

      return this.findSalesCreditNoteById(creditNote.id, payload.organizationId, executor);
    },

/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Sales.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async updateSalesCreditNote(id, organizationId, payload, executor = db) {
      await executor('sales_credit_notes')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          ...(payload.customerId !== undefined ? { customer_id: payload.customerId } : {}),
          ...(payload.salesInvoiceId !== undefined ? { sales_invoice_id: payload.salesInvoiceId } : {}),
          ...(payload.reference !== undefined ? { reference: payload.reference } : {}),
          ...(payload.creditNoteDate !== undefined ? { credit_note_date: payload.creditNoteDate } : {}),
          ...(payload.amount !== undefined ? { amount: payload.amount } : {}),
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          ...(payload.reason !== undefined ? { reason: payload.reason } : {}),
          updated_at: executor.fn.now()
        });

      return this.findSalesCreditNoteById(id, organizationId, executor);
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Sales.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    removeSalesCreditNote(id, organizationId, payload, executor = db) {
      return executor('sales_credit_notes')
        .where({ id, organization_id: organizationId })
        .whereNull('deleted_at')
        .update({
          deleted_at: executor.fn.now(),
          updated_by: payload.updatedBy,
          updated_at: executor.fn.now()
        });
    }
  };
}

module.exports = buildSalesRepository;
