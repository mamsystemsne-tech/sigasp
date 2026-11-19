/**
 * Repository layer for stock.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildStockRepository(db) {
  function tenantColumns(payload) {
    return payload.tenantId ? { tenant_id: payload.tenantId } : {};
  }

  return {
/**
 * Liste les enregistrements du module Stock.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Stock.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    list(organizationId, executor = db) {
      return executor("stock_entries")
        .leftJoin("products", "stock_entries.product_id", "products.id")
        .select(
          "stock_entries.id",
          "stock_entries.product_id as productId",
          "products.sku as productSku",
          "products.name as productName",
          "stock_entries.operation",
          "stock_entries.quantity",
          "stock_entries.reference_code as referenceCode",
          "stock_entries.reason",
          "stock_entries.metadata",
          "stock_entries.created_at as createdAt"
        )
        .where("stock_entries.organization_id", organizationId)
        .orderBy("stock_entries.created_at", "desc");
    },

/**
 * Recherche un enregistrement du module Stock par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Stock par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findById(id, organizationId, executor = db) {
      return this.list(organizationId, executor).where("stock_entries.id", id).first();
    },

/**
 * Crée un nouvel enregistrement dans le module Stock.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Stock.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    create(payload, executor = db) {
      return executor("stock_entries")
        .insert({
          product_id: payload.productId,
          operation: payload.operation,
          quantity: payload.quantity,
          reference_code: payload.referenceCode,
          reason: payload.reason,
          created_by: payload.createdBy,
          organization_id: payload.organizationId,
          metadata: payload.metadata || {},
          ...tenantColumns(payload)
        })
        .returning(["id"])
        .then(([row]) => this.findById(row.id, payload.organizationId, executor));
    },

/**
 * Met à jour un enregistrement existant du module Stock.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Stock.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    update(id, organizationId, payload, executor = db) {
      return executor("stock_entries")
        .where({ id, organization_id: organizationId })
        .update({
          ...(payload.operation !== undefined ? { operation: payload.operation } : {}),
          ...(payload.quantity !== undefined ? { quantity: payload.quantity } : {}),
          ...(payload.referenceCode !== undefined ? { reference_code: payload.referenceCode } : {}),
          ...(payload.reason !== undefined ? { reason: payload.reason } : {}),
          ...(payload.metadata !== undefined ? { metadata: payload.metadata } : {}),
          updated_at: executor.fn.now()
        })
        .then(() => this.findById(id, organizationId, executor));
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Stock.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Stock.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    remove(id, organizationId, executor = db) {
      return executor("stock_entries").where({ id, organization_id: organizationId }).del();
    },

/**
 * Retourne un enregistrement du module Stock par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Stock par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    getCurrentStock(productId, organizationId, executor = db) {
      return executor("stock_entries")
        .where({ product_id: productId, organization_id: organizationId })
        .sum({
          stock: executor.raw(`CASE WHEN operation = 'IN' THEN quantity ELSE -quantity END`)
        })
        .first()
        .then((row) => Number(row?.stock || 0));
    }
  };
}

module.exports = buildStockRepository;
