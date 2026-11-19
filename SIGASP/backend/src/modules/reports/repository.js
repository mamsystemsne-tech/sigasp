/**
 * Repository layer for reports.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildReportsRepository(db) {
  return {
/**
 * Retourne un enregistrement du module Reports par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Reports par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getInventoryReport(organizationId, filters = {}) {
      // État des stocks par produit et entrepôt
      let query = db("stock")
        .join("products", "stock.product_id", "products.id")
        .leftJoin("warehouses", "stock.warehouse_id", "warehouses.id")
        .where("products.organization_id", organizationId)
        .select(
          "products.id as productId",
          "products.name as productName",
          "products.sku",
          "products.unit",
          "warehouses.id as warehouseId",
          "warehouses.name as warehouseName",
          "stock.quantity",
          "stock.min_stock_level as minStockLevel",
          "stock.max_stock_level as maxStockLevel",
          db.raw("CASE WHEN stock.quantity <= stock.min_stock_level THEN 'LOW' WHEN stock.quantity >= stock.max_stock_level THEN 'HIGH' ELSE 'NORMAL' END as stockStatus")
        );

      if (filters.warehouseId) {
        query = query.where("stock.warehouse_id", filters.warehouseId);
      }

      if (filters.productId) {
        query = query.where("products.id", filters.productId);
      }

      return query.orderBy("products.name").orderBy("warehouses.name");
    },

/**
 * Retourne un enregistrement du module Reports par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Reports par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getPurchasesReport(organizationId, filters = {}) {
      // Suivi des commandes et fournisseurs
      let query = db("purchases")
        .join("suppliers", "purchases.supplier_id", "suppliers.id")
        .leftJoin("projects", "purchases.project_id", "projects.id")
        .where("purchases.organization_id", organizationId)
        .select(
          "purchases.id",
          "purchases.reference",
          "purchases.status",
          "purchases.total_amount as totalAmount",
          "purchases.created_at as createdAt",
          "purchases.expected_delivery_date as expectedDeliveryDate",
          "suppliers.name as supplierName",
          "projects.name as projectName",
          db.raw("COUNT(purchase_items.id) as itemCount"),
          db.raw("SUM(purchase_items.quantity * purchase_items.unit_price) as calculatedTotal")
        )
        .leftJoin("purchase_items", "purchases.id", "purchase_items.purchase_id")
        .groupBy("purchases.id", "suppliers.name", "projects.name");

      if (filters.status) {
        query = query.where("purchases.status", filters.status);
      }

      if (filters.supplierId) {
        query = query.where("purchases.supplier_id", filters.supplierId);
      }

      if (filters.startDate) {
        query = query.where("purchases.created_at", ">=", filters.startDate);
      }

      if (filters.endDate) {
        query = query.where("purchases.created_at", "<=", filters.endDate);
      }

      return query.orderBy("purchases.created_at", "desc");
    },

/**
 * Retourne un enregistrement du module Reports par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Reports par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getFinancialReport(organizationId, filters = {}) {
      // Analyse budgétaire et dépenses
      const purchasesQuery = db("purchases")
        .leftJoin("projects", "purchases.project_id", "projects.id")
        .leftJoin("budgets", function() {
          this.on("budgets.project_id", "projects.id")
              .orOn("budgets.organization_id", "purchases.organization_id");
        })
        .where("purchases.organization_id", organizationId)
        .where("purchases.status", "COMPLETED")
        .select(
          "projects.name as projectName",
          "budgets.name as budgetName",
          "budgets.allocated_amount as allocatedAmount",
          db.raw("SUM(purchases.total_amount) as spentAmount"),
          db.raw("budgets.allocated_amount - SUM(purchases.total_amount) as remainingAmount")
        )
        .groupBy("projects.id", "budgets.id", "projects.name", "budgets.name", "budgets.allocated_amount");

      if (filters.projectId) {
        purchasesQuery.where("purchases.project_id", filters.projectId);
      }

      return purchasesQuery;
    },

/**
 * Retourne un enregistrement du module Reports par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Reports par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getProjectsReport(organizationId, filters = {}) {
      // Avancement et performance des projets
      let query = db("projects")
        .leftJoin("budgets", "projects.id", "budgets.project_id")
        .leftJoin("purchases", "projects.id", "purchases.project_id")
        .where("projects.organization_id", organizationId)
        .select(
          "projects.id",
          "projects.name",
          "projects.status",
          "projects.start_date as startDate",
          "projects.end_date as endDate",
          "projects.progress_percentage as progressPercentage",
          db.raw("SUM(budgets.allocated_amount) as totalBudget"),
          db.raw("SUM(CASE WHEN purchases.status = 'COMPLETED' THEN purchases.total_amount ELSE 0 END) as spentAmount"),
          db.raw("COUNT(DISTINCT purchases.id) as purchaseCount")
        )
        .groupBy("projects.id", "projects.name", "projects.status", "projects.start_date", "projects.end_date", "projects.progress_percentage");

      if (filters.status) {
        query = query.where("projects.status", filters.status);
      }

      return query.orderBy("projects.name");
    },

/**
 * Retourne un enregistrement du module Reports par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Reports par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getSuppliersReport(organizationId, filters = {}) {
      // Performance et fiabilité des fournisseurs
      let query = db("suppliers")
        .leftJoin("purchases", "suppliers.id", "purchases.supplier_id")
        .where("suppliers.organization_id", organizationId)
        .select(
          "suppliers.id",
          "suppliers.name",
          "suppliers.email",
          "suppliers.phone",
          "suppliers.rating",
          db.raw("COUNT(purchases.id) as totalPurchases"),
          db.raw("COUNT(CASE WHEN purchases.status = 'COMPLETED' THEN 1 END) as completedPurchases"),
          db.raw("COUNT(CASE WHEN purchases.status = 'CANCELLED' THEN 1 END) as cancelledPurchases"),
          db.raw("AVG(CASE WHEN purchases.status = 'COMPLETED' THEN purchases.total_amount END) as avgOrderValue"),
          db.raw("SUM(CASE WHEN purchases.status = 'COMPLETED' THEN purchases.total_amount ELSE 0 END) as totalSpent")
        )
        .groupBy("suppliers.id", "suppliers.name", "suppliers.email", "suppliers.phone", "suppliers.rating");

      if (filters.minRating) {
        query = query.having("suppliers.rating", ">=", filters.minRating);
      }

      return query.orderBy("suppliers.name");
    },

/**
 * Retourne un enregistrement du module Reports par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Reports par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getSalesReport(organizationId, filters = {}) {
      // Pour SIGASP, les "ventes" pourraient être les paiements reçus
      let query = db("payments")
        .leftJoin("purchases", "payments.purchase_id", "purchases.id")
        .leftJoin("suppliers", "purchases.supplier_id", "suppliers.id")
        .where("payments.organization_id", organizationId)
        .where("payments.status", "COMPLETED")
        .select(
          "payments.id",
          "payments.amount",
          "payments.method",
          "payments.created_at as paymentDate",
          "purchases.reference as purchaseReference",
          "suppliers.name as supplierName"
        );

      if (filters.startDate) {
        query = query.where("payments.created_at", ">=", filters.startDate);
      }

      if (filters.endDate) {
        query = query.where("payments.created_at", "<=", filters.endDate);
      }

      if (filters.method) {
        query = query.where("payments.method", filters.method);
      }

      return query.orderBy("payments.created_at", "desc");
    }
  };
}

module.exports = buildReportsRepository;