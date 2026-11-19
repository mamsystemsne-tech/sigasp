/**
 * Repository layer for stock.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildStockRepository(db) {
  function tenantColumns(payload) {
    if (!payload.tenantId) throw new Error('Tenant scope is required for stock entries');
    return { tenant_id: payload.tenantId };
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
    list(organizationId, tenantId, executor = db) {
      return executor("stock_entries")
        .leftJoin("products", function joinTenantProduct() {
          this.on("stock_entries.product_id", "products.id")
            .andOn("products.organization_id", "=", executor.raw("?", [organizationId]))
            .andOn("products.tenant_id", "=", executor.raw("?", [tenantId]));
        })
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
        .where("stock_entries.tenant_id", tenantId)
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
    findById(id, organizationId, tenantId, executor = db) {
      return this.list(organizationId, tenantId, executor).where("stock_entries.id", id).first();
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
        .then(([row]) => this.findById(row.id, payload.organizationId, payload.tenantId, executor));
    },

    async lockProductForStockChange(productId, organizationId, tenantId, executor = db) {
      return executor('products')
        .where({ id: productId, organization_id: organizationId, tenant_id: tenantId })
        .forUpdate()
        .first();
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
    update(id, organizationId, tenantId, payload, executor = db) {
      void id;
      void organizationId;
      void tenantId;
      void payload;
      void executor;
      const error = new Error('Stock entries are immutable; create a compensating movement');
      error.statusCode = 409;
      error.code = 'STOCK_ENTRY_IMMUTABLE';
      throw error;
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
    getCurrentStock(productId, organizationId, tenantId, executor = db) {
      return executor("stock_entries")
        .where({ product_id: productId, organization_id: organizationId, tenant_id: tenantId })
        .sum({
          stock: executor.raw(`CASE WHEN operation = 'IN' THEN quantity ELSE -quantity END`)
        })
        .first()
        .then((row) => Number(row?.stock || 0));
    }
  };
}

module.exports = buildStockRepository;
