/**
 * Service layer for quote-analysis.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const { z } = require('../../common/schemas');
const { createError } = require('../../common/errors');
const { validate } = require('../../common/validation');
const buildQuoteAnalysisRepository = require('./repository');
const buildPurchasesRepository = require('../purchases/repository');

const quoteItemSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().positive(),
  unitPrice: z.coerce.number().nonnegative(),
  notes: z.string().optional().nullable()
});

const quoteCreateSchema = z.object({
  purchaseRequestId: z.coerce.number().int().positive(),
  supplierId: z.coerce.number().int().positive(),
  leadTime: z.coerce.number().int().positive(),
  deliveryDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  items: z.array(quoteItemSchema).min(1)
});

const quoteUpdateSchema = z.object({
  leadTime: z.coerce.number().int().positive().optional(),
  deliveryDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  status: z.enum(['DRAFT', 'SUBMITTED', 'AWARDED', 'DECLINED']).optional(),
  items: z.array(quoteItemSchema).optional()
});

function buildQuoteAnalysisService({ db }) {
  const repository = buildQuoteAnalysisRepository(db);
  const purchasesRepository = buildPurchasesRepository(db);

  function calculateTotal(items) {
    return items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unitPrice), 0);
  }

  async function generateQuoteReference(organizationId) {
    const { count } = await repository.countTodayQuotes(organizationId);
    const sequence = String(Number(count || 0) + 1).padStart(4, '0');
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `QT-${year}${month}${day}-${sequence}`;
  }

  async function generatePurchaseReference(organizationId) {
    const { count } = await db('purchases')
      .where({ organization_id: organizationId })
      .whereRaw('DATE(created_at) = CURRENT_DATE')
      .count('id as count')
      .first();

    const sequence = String(Number(count || 0) + 1).padStart(4, '0');
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `PUR-${year}${month}${day}-${sequence}`;
  }

  return {
/**
 * Retourne un enregistrement du module Quote Analysis par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Quote Analysis par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getQuotes(filters = {}, userId, userRole, organizationId) {
      let query = db('quotes')
        .select(
          'quotes.*',
          'suppliers.name as supplier_name',
          'purchase_requests.reference as request_reference',
          'purchase_requests.title as request_title'
        )
        .leftJoin('suppliers', 'quotes.supplier_id', 'suppliers.id')
        .leftJoin('purchase_requests', 'quotes.purchase_request_id', 'purchase_requests.id')
        .where('quotes.organization_id', organizationId);

      if (filters.purchase_request_id) {
        query = query.where('quotes.purchase_request_id', filters.purchase_request_id);
      }

      if (filters.supplier_id) {
        query = query.where('quotes.supplier_id', filters.supplier_id);
      }

      if (filters.status) {
        query = query.where('quotes.status', filters.status);
      }

      if (filters.search) {
        query = query.where(function () {
          this.where('quotes.reference', 'ilike', `%${filters.search}%`)
            .orWhere('quotes.notes', 'ilike', `%${filters.search}%`)
            .orWhere('purchase_requests.reference', 'ilike', `%${filters.search}%`)
            .orWhere('suppliers.name', 'ilike', `%${filters.search}%`);
        });
      }

      const page = Number(filters.page || 1);
      const limit = Number(filters.limit || 20);
      const sortBy = filters.sortBy || 'quotes.created_at';
      const sortOrder = filters.sortOrder || 'desc';
      const offset = (page - 1) * limit;

      const [countResult] = await db('quotes')
        .where('organization_id', organizationId)
        .modify((builder) => {
          if (filters.purchase_request_id) builder.where('purchase_request_id', filters.purchase_request_id);
          if (filters.supplier_id) builder.where('supplier_id', filters.supplier_id);
          if (filters.status) builder.where('status', filters.status);
          if (filters.search) {
            builder.where(function () {
              this.where('reference', 'ilike', `%${filters.search}%`)
                .orWhere('notes', 'ilike', `%${filters.search}%`);
            });
          }
        })
        .count('id as count');

      const requests = await query.orderBy(sortBy, sortOrder).limit(limit).offset(offset);

      return {
        data: requests,
        pagination: {
          page,
          limit,
          total: Number(countResult.count || 0),
          pages: Math.ceil(Number(countResult.count || 0) / limit)
        }
      };
    },

/**
 * Retourne un enregistrement du module Quote Analysis par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Quote Analysis par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getQuoteById(id, organizationId) {
      const quote = await repository.findById(id, organizationId);
      if (!quote) return null;
      quote.items = await repository.findItems(id);
      return quote;
    },

/**
 * Crée un nouvel enregistrement dans le module Quote Analysis.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Quote Analysis.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createQuote(data, userId, organizationId) {
      const input = validate(quoteCreateSchema, data);

      const purchaseRequest = await db('purchase_requests')
        .where({ id: input.purchaseRequestId, organization_id: organizationId })
        .first();

      if (!purchaseRequest) {
        throw createError('Purchase request introuvable', 404);
      }

      const supplier = await db('suppliers')
        .where({ id: input.supplierId, organization_id: organizationId })
        .first();

      if (!supplier) {
        throw createError('Fournisseur introuvable', 404);
      }

      const reference = await generateQuoteReference(organizationId);
      const totalPrice = calculateTotal(input.items);
      const quote = await repository.createQuote({
        organizationId,
        purchaseRequestId: input.purchaseRequestId,
        supplierId: input.supplierId,
        reference,
        totalPrice,
        leadTime: input.leadTime,
        deliveryDate: input.deliveryDate || null,
        status: 'SUBMITTED',
        notes: input.notes || null,
        createdBy: userId
      });

      await repository.createQuoteItems(quote.id, input.items, organizationId);
      return this.getQuoteById(quote.id, organizationId);
    },

/**
 * Met à jour un enregistrement existant du module Quote Analysis.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Quote Analysis.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async updateQuote(id, data, userId, userRole, organizationId) {
      const input = validate(quoteUpdateSchema, data);
      const quote = await this.getQuoteById(id, organizationId);

      if (!quote) {
        throw createError('Offre introuvable', 404);
      }

      if (quote.status === 'AWARDED') {
        throw createError('Une offre attribuée ne peut pas être modifiée', 400);
      }

      const payload = {
        ...(input.leadTime !== undefined ? { leadTime: input.leadTime } : {}),
        ...(input.deliveryDate !== undefined ? { deliveryDate: input.deliveryDate } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
        ...(input.status !== undefined ? { status: input.status } : {})
      };

      if (input.items) {
        const items = input.items.map((item) => ({
          ...item,
          lineTotal: Number(item.quantity) * Number(item.unitPrice)
        }));

        payload.totalPrice = calculateTotal(items);
      }

      const updatedQuote = await repository.updateQuote(id, organizationId, payload);

      if (input.items) {
        await repository.replaceItems(id, input.items.map((item) => ({
          ...item,
          lineTotal: Number(item.quantity) * Number(item.unitPrice)
        })), organizationId);
      }

      return this.getQuoteById(id, organizationId);
    },

    async awardQuote(id, userId, organizationId) {
      const quote = await this.getQuoteById(id, organizationId);

      if (!quote) {
        throw createError('Offre introuvable', 404);
      }

      if (quote.status === 'AWARDED') {
        throw createError('Offre déjà attribuée', 400);
      }

      if (quote.status === 'DECLINED') {
        throw createError('Impossible d’attribuer une offre rejetée', 400);
      }

      const trx = await db.transaction();

      try {
        await trx('quotes')
          .where({ id, organization_id: organizationId })
          .update({ status: 'AWARDED', awarded_at: trx.fn.now(), updated_at: trx.fn.now() });

        await repository.markOtherQuotesDeclined(quote.purchase_request_id, id, organizationId, trx);

        const purchaseReference = await generatePurchaseReference(organizationId);
        const purchase = await purchasesRepository.create(
          {
            reference: purchaseReference,
            supplierId: quote.supplier_id,
            status: 'PENDING',
            expectedDate: quote.delivery_date || null,
            notes: `Conversion de l'offre ${quote.reference}`,
            totalAmount: quote.total_price,
            createdBy: userId,
            organizationId,
            items: quote.items.map((item) => ({
              productId: item.product_id,
              quantity: item.quantity,
              unitPrice: item.unit_price,
              lineTotal: item.line_total
            }))
          },
          trx
        );

        await trx.commit();
        return {
          quote: await this.getQuoteById(id, organizationId),
          purchase
        };
      } catch (error) {
        await trx.rollback();
        throw error;
      }
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Quote Analysis.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Quote Analysis.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    async deleteQuote(id, organizationId) {
      const quote = await this.getQuoteById(id, organizationId);
      if (!quote) {
        throw createError('Offre introuvable', 404);
      }
      if (quote.status === 'AWARDED') {
        throw createError('Une offre attribuée ne peut pas être supprimée', 400);
      }
      await repository.deleteQuote(id, organizationId);
      return { success: true };
    }
  };
}

module.exports = buildQuoteAnalysisService;
