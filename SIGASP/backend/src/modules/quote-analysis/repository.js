/**
 * Repository layer for quote-analysis.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildQuoteAnalysisRepository(db) {
  return {
/**
 * Liste les enregistrements du module Quote Analysis.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Quote Analysis.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    list(organizationId, executor = db) {
      return executor('quotes')
        .select(
          'quotes.*',
          'suppliers.name as supplier_name',
          'purchase_requests.reference as request_reference',
          'purchase_requests.title as request_title'
        )
        .leftJoin('suppliers', 'quotes.supplier_id', 'suppliers.id')
        .leftJoin('purchase_requests', 'quotes.purchase_request_id', 'purchase_requests.id')
        .where('quotes.organization_id', organizationId)
        .orderBy('quotes.created_at', 'desc');
    },

/**
 * Recherche un enregistrement du module Quote Analysis par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Quote Analysis par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findById(id, organizationId, executor = db) {
      return this.list(organizationId, executor).where('quotes.id', id).first();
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
    createQuote(quote, executor = db) {
      return executor('quotes')
        .insert({
          organization_id: quote.organizationId,
          purchase_request_id: quote.purchaseRequestId,
          supplier_id: quote.supplierId,
          reference: quote.reference,
          total_price: quote.totalPrice,
          lead_time: quote.leadTime,
          delivery_date: quote.deliveryDate,
          status: quote.status,
          notes: quote.notes,
          created_by: quote.createdBy,
          created_at: executor.fn.now(),
          updated_at: executor.fn.now()
        })
        .returning('*')
        .then((rows) => rows[0]);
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
    createQuoteItems(quoteId, items, organizationId, executor = db) {
      if (!items.length) {
        return Promise.resolve();
      }

      return executor('quote_items').insert(
        items.map((item) => ({
          quote_id: quoteId,
          organization_id: organizationId,
          product_id: item.productId,
          quantity: item.quantity,
          unit_price: item.unitPrice,
          line_total: item.lineTotal,
          notes: item.notes || null,
          created_at: executor.fn.now()
        }))
      );
    },

/**
 * Recherche un enregistrement du module Quote Analysis par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Quote Analysis par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findItems(quoteId, executor = db) {
      return executor('quote_items')
        .select(
          'quote_items.*',
          'products.name as product_name',
          'products.sku as product_sku'
        )
        .leftJoin('products', 'quote_items.product_id', 'products.id')
        .where('quote_items.quote_id', quoteId)
        .orderBy('quote_items.id', 'asc');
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
    updateQuote(id, organizationId, payload, executor = db) {
      return executor('quotes')
        .where({ id, organization_id: organizationId })
        .update({
          ...(payload.totalPrice !== undefined ? { total_price: payload.totalPrice } : {}),
          ...(payload.leadTime !== undefined ? { lead_time: payload.leadTime } : {}),
          ...(payload.deliveryDate !== undefined ? { delivery_date: payload.deliveryDate } : {}),
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          ...(payload.notes !== undefined ? { notes: payload.notes } : {}),
          updated_at: executor.fn.now()
        })
        .then(() => this.findById(id, organizationId, executor));
    },

    replaceItems(quoteId, items, organizationId, executor = db) {
      return executor.transaction(async (trx) => {
        await trx('quote_items').where({ quote_id: quoteId, organization_id: organizationId }).del();

        if (items.length) {
          await trx('quote_items').insert(
            items.map((item) => ({
              quote_id: quoteId,
              organization_id: organizationId,
              product_id: item.productId,
              quantity: item.quantity,
              unit_price: item.unitPrice,
              line_total: item.lineTotal,
              notes: item.notes || null,
              created_at: trx.fn.now()
            }))
          );
        }
      });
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
    deleteQuote(id, organizationId, executor = db) {
      return executor('quotes').where({ id, organization_id: organizationId }).del();
    },

    countTodayQuotes(organizationId, executor = db) {
      return executor('quotes')
        .where({ organization_id: organizationId })
        .whereRaw('DATE(created_at) = CURRENT_DATE')
        .count('id as count')
        .first();
    },

    markOtherQuotesDeclined(purchaseRequestId, winnerQuoteId, organizationId, executor = db) {
      return executor('quotes')
        .where({ purchase_request_id: purchaseRequestId, organization_id: organizationId })
        .whereNot('id', winnerQuoteId)
        .update({ status: 'DECLINED', updated_at: executor.fn.now() });
    }
  };
}

module.exports = buildQuoteAnalysisRepository;
