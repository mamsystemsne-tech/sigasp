/**
 * Sales service layer.
 *
 * Ce module implémente la logique métier du domaine Sales.
 * Il effectue la validation des payloads, applique les règles de
 * référence unique, vérifie les relations d'intégrité et délègue
 * la persistence aux méthodes du repository.
 */
const { z } = require('../../common/schemas');
const { createError } = require('../../common/errors');
const { getTenantContext } = require('../../common/tenant');
const { validate } = require('../../common/validation');

const customerGroupSchema = z.object({
  code: z.string().min(2).max(80),
  name: z.string().min(2).max(255),
  description: z.string().max(2000).optional().nullable()
});

const customerGroupUpdateSchema = customerGroupSchema.partial().refine((data) => Object.keys(data).length > 0, {
  message: 'Au moins un champ doit être fourni'
});

const customerSchema = z.object({
  customerGroupId: z.number().positive().optional().nullable(),
  code: z.string().min(2).max(80),
  name: z.string().min(2).max(255),
  type: z.enum(['ORGANIZATION', 'INDIVIDUAL']).optional(),
  status: z.string().max(50).optional(),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable()
});

const customerUpdateSchema = customerSchema.partial().refine((data) => Object.keys(data).length > 0, {
  message: 'Au moins un champ doit être fourni'
});

const customerContactSchema = z.object({
  customerId: z.number().positive(),
  name: z.string().min(2).max(255),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  role: z.string().max(120).optional().nullable(),
  isPrimary: z.boolean().optional()
});

const customerContactUpdateSchema = customerContactSchema.partial().refine((data) => Object.keys(data).length > 0, {
  message: 'Au moins un champ doit être fourni'
});

const priceListSchema = z.object({
  code: z.string().min(2).max(80),
  name: z.string().min(2).max(255),
  currency: z.string().max(10).optional(),
  validFrom: z.string().optional().nullable(),
  validTo: z.string().optional().nullable(),
  status: z.string().max(50).optional()
});

const priceListUpdateSchema = priceListSchema.partial().refine((data) => Object.keys(data).length > 0, {
  message: 'Au moins un champ doit être fourni'
});

const lineItemSchema = z.object({
  productId: z.number().positive(),
  quantity: z.number().positive(),
  unitPrice: z.number().nonnegative()
});

const salesQuotationSchema = z.object({
  customerId: z.number().positive(),
  reference: z.string().min(2).max(120),
  quotationDate: z.string().optional().nullable(),
  validUntil: z.string().optional().nullable(),
  status: z.string().max(50).optional(),
  currency: z.string().max(10).optional(),
  notes: z.string().optional().nullable(),
  items: z.array(lineItemSchema).min(1)
});

const salesQuotationUpdateSchema = salesQuotationSchema.partial().refine((data) => Object.keys(data).length > 0, {
  message: 'Au moins un champ doit être fourni'
});

const salesOrderSchema = z.object({
  customerId: z.number().positive(),
  quotationId: z.number().positive().optional().nullable(),
  reference: z.string().min(2).max(120),
  orderDate: z.string().optional().nullable(),
  status: z.string().max(50).optional(),
  totalAmount: z.number().nonnegative().optional(),
  currency: z.string().max(10).optional(),
  items: z.array(lineItemSchema).min(1)
});

const salesOrderUpdateSchema = salesOrderSchema.partial().refine((data) => Object.keys(data).length > 0, {
  message: 'Au moins un champ doit être fourni'
});

const salesDeliveryItemSchema = z.object({
  productId: z.number().positive(),
  lotId: z.number().positive().optional().nullable(),
  quantity: z.number().positive()
});

const salesDeliverySchema = z.object({
  salesOrderId: z.number().positive(),
  warehouseId: z.number().positive().optional().nullable(),
  reference: z.string().min(2).max(120),
  deliveryDate: z.string().optional().nullable(),
  status: z.string().max(50).optional(),
  items: z.array(salesDeliveryItemSchema).min(1)
});

const salesDeliveryUpdateSchema = salesDeliverySchema.partial().refine((data) => Object.keys(data).length > 0, {
  message: 'Au moins un champ doit être fourni'
});

const salesReturnItemSchema = z.object({
  productId: z.number().positive(),
  quantity: z.number().positive()
});

const salesReturnSchema = z.object({
  customerId: z.number().positive(),
  salesOrderId: z.number().positive().optional().nullable(),
  reference: z.string().min(2).max(120),
  returnDate: z.string().optional().nullable(),
  status: z.string().max(50).optional(),
  reason: z.string().optional().nullable(),
  items: z.array(salesReturnItemSchema).min(1)
});

const salesReturnUpdateSchema = salesReturnSchema.partial().refine((data) => Object.keys(data).length > 0, {
  message: 'Au moins un champ doit être fourni'
});

const salesInvoiceSchema = z.object({
  customerId: z.number().positive(),
  salesOrderId: z.number().positive().optional().nullable(),
  paymentTermId: z.number().positive().optional().nullable(),
  reference: z.string().min(2).max(120),
  invoiceDate: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
  status: z.string().max(50).optional(),
  totalAmount: z.number().nonnegative().optional(),
  currency: z.string().max(10).optional(),
  notes: z.string().optional().nullable()
});

const salesInvoiceUpdateSchema = salesInvoiceSchema.partial().refine((data) => Object.keys(data).length > 0, {
  message: 'Au moins un champ doit être fourni'
});

const salesCreditNoteSchema = z.object({
  customerId: z.number().positive(),
  salesInvoiceId: z.number().positive().optional().nullable(),
  reference: z.string().min(2).max(120),
  creditNoteDate: z.string().optional().nullable(),
  amount: z.number().nonnegative(),
  status: z.string().max(50).optional(),
  reason: z.string().optional().nullable()
});

const salesCreditNoteUpdateSchema = salesCreditNoteSchema.partial().refine((data) => Object.keys(data).length > 0, {
  message: 'Au moins un champ doit être fourni'
});

/**
 * Normalise un code de référence.
 * Permet d'éviter les divergences de casse et d'espaces.
 */
function normalizeCode(code) {
  return String(code || '').trim().toUpperCase();
}

/**
 * Calcule les totaux des lignes de document commercial.
 * Ajoute la propriété `lineTotal` à chaque ligne.
 */
function computeLineTotals(items) {
  return items.map((item) => ({
    ...item,
    lineTotal: Number(item.quantity) * Number(item.unitPrice)
  }));
}

function buildSalesService({ salesRepository }) {
  return {
    // Customer group operations
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listCustomerGroups(organizationId, executor) {
      return salesRepository.listCustomerGroups(organizationId, executor);
    },

/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getCustomerGroupById(id, organizationId, executor) {
      const group = await salesRepository.findCustomerGroupById(id, organizationId, executor);
      if (!group) {
        throw createError('Groupe client introuvable', 404);
      }
      return group;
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
    async createCustomerGroup(payload, userContext, createdBy, executor) {
      const { organizationId, tenantId } = getTenantContext(userContext);
      const input = validate(customerGroupSchema, payload);
      input.code = normalizeCode(input.code);

      const existing = await salesRepository.findCustomerGroupByCode(input.code, organizationId, executor);
      if (existing) {
        throw createError('Code de groupe client déjà utilisé', 409);
      }

      return salesRepository.createCustomerGroup({
        ...input,
        organizationId,
        tenantId,
        createdBy
      }, executor);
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
    async updateCustomerGroup(id, payload, organizationId, updatedBy, executor) {
      const input = validate(customerGroupUpdateSchema, payload);
      const current = await salesRepository.findCustomerGroupById(id, organizationId, executor);
      if (!current) {
        throw createError('Groupe client introuvable', 404);
      }

      if (input.code !== undefined) {
        input.code = normalizeCode(input.code);
        const existing = await salesRepository.findCustomerGroupByCode(input.code, organizationId, executor);
        if (existing && Number(existing.id) !== Number(id)) {
          throw createError('Code de groupe client déjà utilisé', 409);
        }
      }

      return salesRepository.updateCustomerGroup(id, organizationId, { ...input, updatedBy }, executor);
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
    async removeCustomerGroup(id, organizationId, updatedBy, executor) {
      const current = await salesRepository.findCustomerGroupById(id, organizationId, executor);
      if (!current) {
        throw createError('Groupe client introuvable', 404);
      }
      await salesRepository.removeCustomerGroup(id, organizationId, { updatedBy }, executor);
      return { deleted: true };
    },

    // Customer operations
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listCustomers(organizationId, executor) {
      return salesRepository.listCustomers(organizationId, executor);
    },

/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getCustomerById(id, organizationId, executor) {
      const customer = await salesRepository.findCustomerById(id, organizationId, executor);
      if (!customer) {
        throw createError('Client introuvable', 404);
      }
      return customer;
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
    async createCustomer(payload, userContext, createdBy, executor) {
      const { organizationId, tenantId } = getTenantContext(userContext);
      const input = validate(customerSchema, payload);
      input.code = normalizeCode(input.code);

      // Vérifie l'unicité du code client dans l'organisation.

      const existing = await salesRepository.findCustomerByCode(input.code, organizationId, executor);
      if (existing) {
        throw createError('Code client déjà utilisé', 409);
      }

      if (input.customerGroupId) {
        const group = await salesRepository.findCustomerGroupById(input.customerGroupId, organizationId, executor);
        if (!group) {
          throw createError('Groupe client introuvable', 404);
        }
      }

      return salesRepository.createCustomer({
        ...input,
        organizationId,
        tenantId,
        createdBy
      }, executor);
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
    async updateCustomer(id, payload, organizationId, updatedBy, executor) {
      const input = validate(customerUpdateSchema, payload);
      const current = await salesRepository.findCustomerById(id, organizationId, executor);
      if (!current) {
        throw createError('Client introuvable', 404);
      }

      if (input.code !== undefined) {
        input.code = normalizeCode(input.code);
        const existing = await salesRepository.findCustomerByCode(input.code, organizationId, executor);
        if (existing && Number(existing.id) !== Number(id)) {
          throw createError('Code client déjà utilisé', 409);
        }
      }

      if (input.customerGroupId !== undefined && input.customerGroupId !== null) {
        const group = await salesRepository.findCustomerGroupById(input.customerGroupId, organizationId, executor);
        if (!group) {
          throw createError('Groupe client introuvable', 404);
        }
      }

      return salesRepository.updateCustomer(id, organizationId, { ...input, updatedBy }, executor);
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
    async removeCustomer(id, organizationId, updatedBy, executor) {
      const current = await salesRepository.findCustomerById(id, organizationId, executor);
      if (!current) {
        throw createError('Client introuvable', 404);
      }
      await salesRepository.removeCustomer(id, organizationId, { updatedBy }, executor);
      return { deleted: true };
    },

    // Customer contact operations
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listCustomerContacts(organizationId, executor) {
      return salesRepository.listCustomerContacts(organizationId, executor);
    },

/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getCustomerContactById(id, organizationId, executor) {
      const contact = await salesRepository.findCustomerContactById(id, organizationId, executor);
      if (!contact) {
        throw createError('Contact client introuvable', 404);
      }
      return contact;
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
    async createCustomerContact(payload, userContext, createdBy, executor) {
      const { organizationId, tenantId } = getTenantContext(userContext);
      const input = validate(customerContactSchema, payload);

      const customer = await salesRepository.findCustomerById(input.customerId, organizationId, executor);
      if (!customer) {
        throw createError('Client introuvable', 404);
      }

      return salesRepository.createCustomerContact({
        ...input,
        organizationId,
        tenantId,
        createdBy
      }, executor);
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
    async updateCustomerContact(id, payload, organizationId, updatedBy, executor) {
      const input = validate(customerContactUpdateSchema, payload);
      const current = await salesRepository.findCustomerContactById(id, organizationId, executor);
      if (!current) {
        throw createError('Contact client introuvable', 404);
      }
      return salesRepository.updateCustomerContact(id, organizationId, { ...input, updatedBy }, executor);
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
    async removeCustomerContact(id, organizationId, updatedBy, executor) {
      const current = await salesRepository.findCustomerContactById(id, organizationId, executor);
      if (!current) {
        throw createError('Contact client introuvable', 404);
      }
      await salesRepository.removeCustomerContact(id, organizationId, { updatedBy }, executor);
      return { deleted: true };
    },

    // Price list operations
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listPriceLists(organizationId, executor) {
      return salesRepository.listPriceLists(organizationId, executor);
    },

/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getPriceListById(id, organizationId, executor) {
      const priceList = await salesRepository.findPriceListById(id, organizationId, executor);
      if (!priceList) {
        throw createError('Catalogue de prix introuvable', 404);
      }
      return priceList;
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
    async createPriceList(payload, userContext, createdBy, executor) {
      const { organizationId, tenantId } = getTenantContext(userContext);
      const input = validate(priceListSchema, payload);
      input.code = normalizeCode(input.code);

      const existing = await salesRepository.findPriceListByCode(input.code, organizationId, executor);
      if (existing) {
        throw createError('Code de catalogue de prix déjà utilisé', 409);
      }

      return salesRepository.createPriceList({
        ...input,
        organizationId,
        tenantId,
        createdBy
      }, executor);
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
    async updatePriceList(id, payload, organizationId, updatedBy, executor) {
      const input = validate(priceListUpdateSchema, payload);
      const current = await salesRepository.findPriceListById(id, organizationId, executor);
      if (!current) {
        throw createError('Catalogue de prix introuvable', 404);
      }

      if (input.code !== undefined) {
        input.code = normalizeCode(input.code);
        const existing = await salesRepository.findPriceListByCode(input.code, organizationId, executor);
        if (existing && Number(existing.id) !== Number(id)) {
          throw createError('Code de catalogue de prix déjà utilisé', 409);
        }
      }

      return salesRepository.updatePriceList(id, organizationId, { ...input, updatedBy }, executor);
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
    async removePriceList(id, organizationId, updatedBy, executor) {
      const current = await salesRepository.findPriceListById(id, organizationId, executor);
      if (!current) {
        throw createError('Catalogue de prix introuvable', 404);
      }
      await salesRepository.removePriceList(id, organizationId, { updatedBy }, executor);
      return { deleted: true };
    },

    // Sales quotation operations
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listSalesQuotations(organizationId, executor) {
      return salesRepository.listSalesQuotations(organizationId, executor);
    },

/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getSalesQuotationById(id, organizationId, executor) {
      const quotation = await salesRepository.findSalesQuotationById(id, organizationId, executor);
      if (!quotation) {
        throw createError('Devis introuvable', 404);
      }
      return quotation;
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
    async createSalesQuotation(payload, userContext, createdBy, executor) {
      const { organizationId, tenantId } = getTenantContext(userContext);
      const input = validate(salesQuotationSchema, payload);
      input.reference = normalizeCode(input.reference);
      input.quotationDate = input.quotationDate || new Date().toISOString().slice(0, 10);
      const items = computeLineTotals(input.items);
      const totalAmount = items.reduce((sum, item) => sum + item.lineTotal, 0);

      // Vérifie que la référence de devis est unique dans l'organisation.

      const existing = await salesRepository.findSalesQuotationByReference(input.reference, organizationId, executor);
      if (existing) {
        throw createError('Référence de devis déjà utilisée', 409);
      }

      const customer = await salesRepository.findCustomerById(input.customerId, organizationId, executor);
      if (!customer) {
        throw createError('Client introuvable', 404);
      }

      return salesRepository.createSalesQuotation({
        ...input,
        items,
        totalAmount,
        organizationId,
        tenantId,
        createdBy
      }, executor);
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
    async updateSalesQuotation(id, payload, organizationId, updatedBy, executor) {
      const input = validate(salesQuotationUpdateSchema, payload);
      const current = await salesRepository.findSalesQuotationById(id, organizationId, executor);
      if (!current) {
        throw createError('Devis introuvable', 404);
      }

      if (input.reference !== undefined) {
        input.reference = normalizeCode(input.reference);
        const existing = await salesRepository.findSalesQuotationByReference(input.reference, organizationId, executor);
        if (existing && Number(existing.id) !== Number(id)) {
          throw createError('Référence de devis déjà utilisée', 409);
        }
      }

      if (input.customerId !== undefined) {
        const customer = await salesRepository.findCustomerById(input.customerId, organizationId, executor);
        if (!customer) {
          throw createError('Client introuvable', 404);
        }
      }

      if (input.items !== undefined) {
        const items = computeLineTotals(input.items);
        const totalAmount = items.reduce((sum, item) => sum + item.lineTotal, 0);
        return salesRepository.updateSalesQuotation(id, organizationId, { ...input, items, totalAmount, updatedBy }, executor);
      }

      return salesRepository.updateSalesQuotation(id, organizationId, { ...input, updatedBy }, executor);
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
    async removeSalesQuotation(id, organizationId, updatedBy, executor) {
      const current = await salesRepository.findSalesQuotationById(id, organizationId, executor);
      if (!current) {
        throw createError('Devis introuvable', 404);
      }
      await salesRepository.removeSalesQuotation(id, organizationId, { updatedBy }, executor);
      return { deleted: true };
    },

    // Sales order operations
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listSalesOrders(organizationId, executor) {
      return salesRepository.listSalesOrders(organizationId, executor);
    },

/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getSalesOrderById(id, organizationId, executor) {
      const order = await salesRepository.findSalesOrderById(id, organizationId, executor);
      if (!order) {
        throw createError('Commande client introuvable', 404);
      }
      return order;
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
    async createSalesOrder(payload, userContext, createdBy, executor) {
      const { organizationId, tenantId } = getTenantContext(userContext);
      const input = validate(salesOrderSchema, payload);
      input.reference = normalizeCode(input.reference);
      input.orderDate = input.orderDate || new Date().toISOString().slice(0, 10);
      const items = computeLineTotals(input.items);
      const totalAmount = items.reduce((sum, item) => sum + item.lineTotal, 0);

      // Vérifie l'unicité et l'existence des entités liées.

      const existing = await salesRepository.findSalesOrderByReference(input.reference, organizationId, executor);
      if (existing) {
        throw createError('Référence de commande déjà utilisée', 409);
      }

      const customer = await salesRepository.findCustomerById(input.customerId, organizationId, executor);
      if (!customer) {
        throw createError('Client introuvable', 404);
      }

      if (input.quotationId) {
        const quotation = await salesRepository.findSalesQuotationById(input.quotationId, organizationId, executor);
        if (!quotation) {
          throw createError('Devis introuvable', 404);
        }
      }

      return salesRepository.createSalesOrder({
        ...input,
        items,
        totalAmount,
        organizationId,
        tenantId,
        createdBy
      }, executor);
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
    async updateSalesOrder(id, payload, organizationId, updatedBy, executor) {
      const input = validate(salesOrderUpdateSchema, payload);
      const current = await salesRepository.findSalesOrderById(id, organizationId, executor);
      if (!current) {
        throw createError('Commande client introuvable', 404);
      }

      if (input.reference !== undefined) {
        input.reference = normalizeCode(input.reference);
        const existing = await salesRepository.findSalesOrderByReference(input.reference, organizationId, executor);
        if (existing && Number(existing.id) !== Number(id)) {
          throw createError('Référence de commande déjà utilisée', 409);
        }
      }

      if (input.customerId !== undefined) {
        const customer = await salesRepository.findCustomerById(input.customerId, organizationId, executor);
        if (!customer) {
          throw createError('Client introuvable', 404);
        }
      }

      if (input.quotationId !== undefined && input.quotationId !== null) {
        const quotation = await salesRepository.findSalesQuotationById(input.quotationId, organizationId, executor);
        if (!quotation) {
          throw createError('Devis introuvable', 404);
        }
      }

      if (input.items !== undefined) {
        const items = computeLineTotals(input.items);
        const totalAmount = items.reduce((sum, item) => sum + item.lineTotal, 0);
        return salesRepository.updateSalesOrder(id, organizationId, { ...input, items, totalAmount, updatedBy }, executor);
      }

      return salesRepository.updateSalesOrder(id, organizationId, { ...input, updatedBy }, executor);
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
    async removeSalesOrder(id, organizationId, updatedBy, executor) {
      const current = await salesRepository.findSalesOrderById(id, organizationId, executor);
      if (!current) {
        throw createError('Commande client introuvable', 404);
      }
      await salesRepository.removeSalesOrder(id, organizationId, { updatedBy }, executor);
      return { deleted: true };
    },

    // Sales delivery operations
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listSalesDeliveries(organizationId, executor) {
      return salesRepository.listSalesDeliveries(organizationId, executor);
    },

/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getSalesDeliveryById(id, organizationId, executor) {
      const delivery = await salesRepository.findSalesDeliveryById(id, organizationId, executor);
      if (!delivery) {
        throw createError('Livraison introuvable', 404);
      }
      return delivery;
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
    async createSalesDelivery(payload, userContext, createdBy, executor) {
      const { organizationId, tenantId } = getTenantContext(userContext);
      const input = validate(salesDeliverySchema, payload);
      input.reference = normalizeCode(input.reference);
      input.deliveryDate = input.deliveryDate || new Date().toISOString().slice(0, 10);

      const order = await salesRepository.findSalesOrderById(input.salesOrderId, organizationId, executor);
      if (!order) {
        throw createError('Commande client introuvable', 404);
      }

      return salesRepository.createSalesDelivery({
        ...input,
        organizationId,
        tenantId,
        createdBy
      }, executor);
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
    async updateSalesDelivery(id, payload, organizationId, updatedBy, executor) {
      const input = validate(salesDeliveryUpdateSchema, payload);
      const current = await salesRepository.findSalesDeliveryById(id, organizationId, executor);
      if (!current) {
        throw createError('Livraison introuvable', 404);
      }

      if (input.salesOrderId !== undefined && input.salesOrderId !== null) {
        const order = await salesRepository.findSalesOrderById(input.salesOrderId, organizationId, executor);
        if (!order) {
          throw createError('Commande client introuvable', 404);
        }
      }

      return salesRepository.updateSalesDelivery(id, organizationId, { ...input, updatedBy }, executor);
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
    async removeSalesDelivery(id, organizationId, updatedBy, executor) {
      const current = await salesRepository.findSalesDeliveryById(id, organizationId, executor);
      if (!current) {
        throw createError('Livraison introuvable', 404);
      }
      await salesRepository.removeSalesDelivery(id, organizationId, { updatedBy }, executor);
      return { deleted: true };
    },

    // Sales return operations
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listSalesReturns(organizationId, executor) {
      return salesRepository.listSalesReturns(organizationId, executor);
    },

/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getSalesReturnById(id, organizationId, executor) {
      const returnRecord = await salesRepository.findSalesReturnById(id, organizationId, executor);
      if (!returnRecord) {
        throw createError('Retour client introuvable', 404);
      }
      return returnRecord;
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
    async createSalesReturn(payload, userContext, createdBy, executor) {
      const { organizationId, tenantId } = getTenantContext(userContext);
      const input = validate(salesReturnSchema, payload);
      input.reference = normalizeCode(input.reference);
      input.returnDate = input.returnDate || new Date().toISOString().slice(0, 10);

      const customer = await salesRepository.findCustomerById(input.customerId, organizationId, executor);
      if (!customer) {
        throw createError('Client introuvable', 404);
      }

      if (input.salesOrderId) {
        const order = await salesRepository.findSalesOrderById(input.salesOrderId, organizationId, executor);
        if (!order) {
          throw createError('Commande client introuvable', 404);
        }
      }

      return salesRepository.createSalesReturn({
        ...input,
        organizationId,
        tenantId,
        createdBy
      }, executor);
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
    async updateSalesReturn(id, payload, organizationId, updatedBy, executor) {
      const input = validate(salesReturnUpdateSchema, payload);
      const current = await salesRepository.findSalesReturnById(id, organizationId, executor);
      if (!current) {
        throw createError('Retour client introuvable', 404);
      }

      if (input.customerId !== undefined) {
        const customer = await salesRepository.findCustomerById(input.customerId, organizationId, executor);
        if (!customer) {
          throw createError('Client introuvable', 404);
        }
      }

      if (input.salesOrderId !== undefined && input.salesOrderId !== null) {
        const order = await salesRepository.findSalesOrderById(input.salesOrderId, organizationId, executor);
        if (!order) {
          throw createError('Commande client introuvable', 404);
        }
      }

      return salesRepository.updateSalesReturn(id, organizationId, { ...input, updatedBy }, executor);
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
    async removeSalesReturn(id, organizationId, updatedBy, executor) {
      const current = await salesRepository.findSalesReturnById(id, organizationId, executor);
      if (!current) {
        throw createError('Retour client introuvable', 404);
      }
      await salesRepository.removeSalesReturn(id, organizationId, { updatedBy }, executor);
      return { deleted: true };
    },

    // Sales invoice operations
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listSalesInvoices(organizationId, executor) {
      return salesRepository.listSalesInvoices(organizationId, executor);
    },

/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getSalesInvoiceById(id, organizationId, executor) {
      const invoice = await salesRepository.findSalesInvoiceById(id, organizationId, executor);
      if (!invoice) {
        throw createError('Facture client introuvable', 404);
      }
      return invoice;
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
    async createSalesInvoice(payload, userContext, createdBy, executor) {
      const { organizationId, tenantId } = getTenantContext(userContext);
      const input = validate(salesInvoiceSchema, payload);
      input.reference = normalizeCode(input.reference);
      input.invoiceDate = input.invoiceDate || new Date().toISOString().slice(0, 10);

      const existing = await salesRepository.findSalesInvoiceByReference(input.reference, organizationId, executor);
      if (existing) {
        throw createError('Référence de facture déjà utilisée', 409);
      }

      // Par défaut, notes est stocké explicitement pour préserver le champ.

      const customer = await salesRepository.findCustomerById(input.customerId, organizationId, executor);
      if (!customer) {
        throw createError('Client introuvable', 404);
      }

      if (input.salesOrderId) {
        const order = await salesRepository.findSalesOrderById(input.salesOrderId, organizationId, executor);
        if (!order) {
          throw createError('Commande client introuvable', 404);
        }
      }

      if (input.paymentTermId) {
        const paymentTerm = await salesRepository.findPaymentTermById(input.paymentTermId, organizationId, executor);
        if (!paymentTerm) {
          throw createError('Condition de paiement introuvable', 404);
        }
      }

      return salesRepository.createSalesInvoice({
        ...input,
        organizationId,
        tenantId,
        createdBy
      }, executor);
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
    async updateSalesInvoice(id, payload, organizationId, updatedBy, executor) {
      const input = validate(salesInvoiceUpdateSchema, payload);
      const current = await salesRepository.findSalesInvoiceById(id, organizationId, executor);
      if (!current) {
        throw createError('Facture client introuvable', 404);
      }

      if (input.customerId !== undefined) {
        const customer = await salesRepository.findCustomerById(input.customerId, organizationId, executor);
        if (!customer) {
          throw createError('Client introuvable', 404);
        }
      }

      if (input.salesOrderId !== undefined && input.salesOrderId !== null) {
        const order = await salesRepository.findSalesOrderById(input.salesOrderId, organizationId, executor);
        if (!order) {
          throw createError('Commande client introuvable', 404);
        }
      }

      if (input.paymentTermId !== undefined && input.paymentTermId !== null) {
        const paymentTerm = await salesRepository.findPaymentTermById(input.paymentTermId, organizationId, executor);
        if (!paymentTerm) {
          throw createError('Condition de paiement introuvable', 404);
        }
      }

      return salesRepository.updateSalesInvoice(id, organizationId, { ...input, updatedBy }, executor);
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
    async removeSalesInvoice(id, organizationId, updatedBy, executor) {
      const current = await salesRepository.findSalesInvoiceById(id, organizationId, executor);
      if (!current) {
        throw createError('Facture client introuvable', 404);
      }
      await salesRepository.removeSalesInvoice(id, organizationId, { updatedBy }, executor);
      return { deleted: true };
    },

    // Sales credit note operations
/**
 * Liste les enregistrements du module Sales.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listSalesCreditNotes(organizationId, executor) {
      return salesRepository.listSalesCreditNotes(organizationId, executor);
    },

/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Sales par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getSalesCreditNoteById(id, organizationId, executor) {
      const creditNote = await salesRepository.findSalesCreditNoteById(id, organizationId, executor);
      if (!creditNote) {
        throw createError('Avoir introuvable', 404);
      }
      return creditNote;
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
    async createSalesCreditNote(payload, userContext, createdBy, executor) {
      const { organizationId, tenantId } = getTenantContext(userContext);
      const input = validate(salesCreditNoteSchema, payload);
      input.reference = normalizeCode(input.reference);
      input.creditNoteDate = input.creditNoteDate || new Date().toISOString().slice(0, 10);

      const existing = await salesRepository.findSalesCreditNoteByReference(input.reference, organizationId, executor);
      if (existing) {
        throw createError('Référence d’avoir déjà utilisée', 409);
      }

      const customer = await salesRepository.findCustomerById(input.customerId, organizationId, executor);
      if (!customer) {
        throw createError('Client introuvable', 404);
      }

      if (input.salesInvoiceId) {
        const invoice = await salesRepository.findSalesInvoiceById(input.salesInvoiceId, organizationId, executor);
        if (!invoice) {
          throw createError('Facture client introuvable', 404);
        }
      }

      return salesRepository.createSalesCreditNote({
        ...input,
        organizationId,
        tenantId,
        createdBy
      }, executor);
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
    async updateSalesCreditNote(id, payload, organizationId, updatedBy, executor) {
      const input = validate(salesCreditNoteUpdateSchema, payload);
      const current = await salesRepository.findSalesCreditNoteById(id, organizationId, executor);
      if (!current) {
        throw createError('Avoir introuvable', 404);
      }

      if (input.customerId !== undefined) {
        const customer = await salesRepository.findCustomerById(input.customerId, organizationId, executor);
        if (!customer) {
          throw createError('Client introuvable', 404);
        }
      }

      if (input.salesInvoiceId !== undefined && input.salesInvoiceId !== null) {
        const invoice = await salesRepository.findSalesInvoiceById(input.salesInvoiceId, organizationId, executor);
        if (!invoice) {
          throw createError('Facture client introuvable', 404);
        }
      }

      return salesRepository.updateSalesCreditNote(id, organizationId, { ...input, updatedBy }, executor);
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
    async removeSalesCreditNote(id, organizationId, updatedBy, executor) {
      const current = await salesRepository.findSalesCreditNoteById(id, organizationId, executor);
      if (!current) {
        throw createError('Avoir introuvable', 404);
      }
      await salesRepository.removeSalesCreditNote(id, organizationId, { updatedBy }, executor);
      return { deleted: true };
    }
  };
}

module.exports = buildSalesService;
