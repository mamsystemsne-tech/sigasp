/**
 * Repository layer for receivings.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildReceivingsRepository(db) {
  return {
/**
 * Liste les enregistrements du module Receivings.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Receivings.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listPending(organizationId, executor = db) {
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
        .whereNotIn("purchases.status", ["RECEIVED", "CANCELLED"])
        .orderBy("purchases.created_at", "desc");
    },

/**
 * Recherche un enregistrement du module Receivings par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Receivings par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    async findById(id, organizationId, executor = db) {
      const purchase = await executor("purchases")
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
        .where({ "purchases.id": id, "purchases.organization_id": organizationId })
        .first();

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
    }
  };
}

module.exports = buildReceivingsRepository;
