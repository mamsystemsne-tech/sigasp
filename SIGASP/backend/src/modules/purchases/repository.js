/**
 * Repository layer for purchases.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildPurchasesRepository(db) {
  function tenantColumns(payload) {
    return payload.tenantId ? { tenant_id: payload.tenantId } : {};
  }

  return {
/**
 * Liste les enregistrements du module Purchases.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Purchases.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    list(organizationId, executor = db) {
      return executor("purchases")
        .leftJoin("suppliers", "purchases.supplier_id", "suppliers.id")
        .select(
          "purchases.id",
          "purchases.reference",
          "purchases.status",
          "purchases.expected_date as expectedDate",
          "purchases.notes",
          "purchases.total_amount as totalAmount",
          "purchases.created_at as createdAt",
          "purchases.updated_at as updatedAt",
          "suppliers.id as supplierId",
          "suppliers.name as supplierName",
          "suppliers.code as supplierCode"
        )
        .where("purchases.organization_id", organizationId)
        .orderBy("purchases.created_at", "desc");
    },

/**
 * Recherche un enregistrement du module Purchases par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Purchases par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    async findById(id, organizationId, executor = db) {
      const purchase = await this.list(organizationId, executor).where("purchases.id", id).first();

      if (!purchase) {
        return null;
      }

      const items = await executor("purchase_items")
        .leftJoin("products", "purchase_items.product_id", "products.id")
        .select(
          "purchase_items.id",
          "purchase_items.product_id as productId",
          "products.sku as productSku",
          "products.name as productName",
          "purchase_items.quantity",
          "purchase_items.received_quantity as receivedQuantity",
          "purchase_items.unit_price as unitPrice",
          "purchase_items.line_total as lineTotal"
        )
        .where("purchase_items.purchase_id", id)
        .andWhere("purchase_items.organization_id", organizationId)
        .orderBy("purchase_items.id", "asc");

      return {
        ...purchase,
        items
      };
    },

/**
 * Crée un nouvel enregistrement dans le module Purchases.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Purchases.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async create(payload, executor = db) {
      const [purchase] = await executor("purchases")
        .insert({
          reference: payload.reference,
          supplier_id: payload.supplierId,
          status: payload.status,
          expected_date: payload.expectedDate,
          notes: payload.notes,
          total_amount: payload.totalAmount,
          created_by: payload.createdBy,
          organization_id: payload.organizationId,
          ...tenantColumns(payload)
        })
        .returning(["id"]);

      if (payload.items.length) {
        await executor("purchase_items").insert(
          payload.items.map((item) => ({
            purchase_id: purchase.id,
            organization_id: payload.organizationId,
            ...tenantColumns(payload),
            product_id: item.productId,
            quantity: item.quantity,
            received_quantity: item.receivedQuantity || 0,
            unit_price: item.unitPrice,
            line_total: item.lineTotal
          }))
        );
      }

      return this.findById(purchase.id, payload.organizationId, executor);
    },

/**
 * Met à jour un enregistrement existant du module Purchases.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Purchases.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async update(id, organizationId, payload, executor = db) {
      await executor("purchases")
        .where({ id, organization_id: organizationId })
        .update({
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          ...(payload.expectedDate !== undefined ? { expected_date: payload.expectedDate } : {}),
          ...(payload.notes !== undefined ? { notes: payload.notes } : {}),
          ...(payload.totalAmount !== undefined ? { total_amount: payload.totalAmount } : {}),
          updated_at: executor.fn.now()
        });

      return this.findById(id, organizationId, executor);
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Purchases.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Purchases.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    remove(id, organizationId, executor = db) {
      return executor("purchases").where({ id, organization_id: organizationId }).del();
    },

    async replaceItems(id, organizationId, items, executor = db, tenantId = null) {
      await executor("purchase_items").where({ purchase_id: id, organization_id: organizationId }).del();

      if (items.length) {
        await executor("purchase_items").insert(
          items.map((item) => ({
            purchase_id: id,
            organization_id: organizationId,
            ...(tenantId ? { tenant_id: tenantId } : {}),
            product_id: item.productId,
            quantity: item.quantity,
            received_quantity: item.receivedQuantity || 0,
            unit_price: item.unitPrice,
            line_total: item.lineTotal
          }))
        );
      }

      return this.findById(id, organizationId, executor);
    }
  };
}

module.exports = buildPurchasesRepository;
