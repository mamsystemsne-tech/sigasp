/**
 * Routes module for dashboard.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

async function dashboardRoutes(fastify) {
  fastify.get(
    "/metrics",
    { preHandler: [fastify.authenticate, fastify.auth.requirePermission("products:read")] },
    async (request) => {
      const organizationId = request.user.organizationId;
      const isSqlite = fastify.db.client?.config?.client === 'better-sqlite3' || fastify.db.client?.config?.client === 'sqlite3';
      try {

      // Métriques de base
      const [productsTotal] = await fastify.db("products")
        .where("organization_id", organizationId)
        .count("* as count");

      const stockTotalRaw = await fastify.db.raw(`
        SELECT COALESCE(SUM(CASE WHEN operation = 'IN' THEN quantity ELSE -quantity END), 0) as total
        FROM stock_entries
        WHERE organization_id = ?
      `, [organizationId]);

      const stockTotalRow = stockTotalRaw.rows?.[0] || stockTotalRaw[0] || { total: 0 };
      const stockTotal = Number(stockTotalRow.total || 0);

      const [pendingPurchases] = await fastify.db("purchases")
        .where("organization_id", organizationId)
        .whereIn("status", ["PENDING", "PARTIALLY_RECEIVED"])
        .count("* as count");

      const [paymentsThisMonth] = await fastify.db("payments")
        .where("organization_id", organizationId)
        .whereRaw(
          isSqlite
            ? "strftime('%Y-%m', paid_at) = strftime('%Y-%m', 'now')"
            : "to_char(paid_at, 'YYYY-MM') = to_char(now(), 'YYYY-MM')"
        )
        .sum("amount as total");

      const [pendingPurchaseRequests] = await fastify.db("purchase_requests")
        .where("organization_id", organizationId)
        .whereIn("status", ["DRAFT", "PENDING_APPROVAL"])
        .count("* as count");

      const [activeAlerts] = await fastify.db("alerts")
        .where("organization_id", organizationId)
        .where("status", "ACTIVE")
        .count("* as count");

      const [documentsTotal] = await fastify.db("documents")
        .where("organization_id", organizationId)
        .count("* as count");

      // Nouvelles métriques
      const [totalSuppliers] = await fastify.db("suppliers")
        .where("organization_id", organizationId)
        .count("* as count");

      const [totalProjects] = await fastify.db("projects")
        .where("organization_id", organizationId)
        .count("* as count");

      const [activeBudgets] = await fastify.db("budgets")
        .where("organization_id", organizationId)
        .whereRaw(
          isSqlite
            ? "strftime('%Y', created_at) = strftime('%Y', 'now')"
            : "extract(year from created_at) = extract(year from now())"
        )
        .count("* as count");

      const [totalUsers] = await fastify.db("users")
        .where("organization_id", organizationId)
        .count("* as count");

      const [lowStockProducts] = await fastify.db("products")
        .where("organization_id", organizationId)
        .whereRaw(`
          id IN (
            SELECT product_id FROM stock_entries 
            WHERE organization_id = ? 
            GROUP BY product_id 
            HAVING SUM(CASE WHEN operation = 'IN' THEN quantity ELSE -quantity END) <= stock_min
          )
        `, [organizationId])
        .count("* as count");

      const [completedPurchases] = await fastify.db("purchases")
        .where("organization_id", organizationId)
        .whereIn("status", ["RECEIVED", "PARTIALLY_RECEIVED"])
        .count("* as count");

      const [totalPurchases] = await fastify.db("purchases")
        .where("organization_id", organizationId)
        .count("* as count");

      const deliveryRate = totalPurchases.count > 0
        ? Math.round((completedPurchases.count / totalPurchases.count) * 100)
        : 0;

      // KPI supplémentaires
      // Valeur totale du stock - calculer le stock pour chaque produit et multiplier par le prix
      const totalStockValueRaw = await fastify.db.raw(`
        SELECT COALESCE(SUM(
          (
            SELECT COALESCE(SUM(CASE WHEN operation = 'IN' THEN quantity ELSE -quantity END), 0)
            FROM stock_entries se 
            WHERE se.product_id = p.id AND se.organization_id = ?
          ) * p.unit_price
        ), 0) as total_value
        FROM products p 
        WHERE p.organization_id = ?
      `, [organizationId, organizationId]);
      
      const totalStockValueRow = totalStockValueRaw.rows?.[0] || totalStockValueRaw[0] || { total_value: 0 };
      const totalStockValue = totalStockValueRow.total_value || 0;

      const [totalPurchaseCost] = await fastify.db("purchases")
        .where("organization_id", organizationId)
        .whereRaw(
          isSqlite
            ? "strftime('%Y', created_at) = strftime('%Y', 'now')"
            : "extract(year from created_at) = extract(year from now())"
        )
        .sum("total_amount as total");

      // Valeur des produits en rupture (stock = 0)
      const outOfStockValueRaw = await fastify.db.raw(`
        SELECT COALESCE(SUM(
          CASE 
            WHEN COALESCE(
              (SELECT SUM(CASE WHEN operation = 'IN' THEN quantity ELSE -quantity END)
               FROM stock_entries se WHERE se.product_id = p.id AND se.organization_id = ?), 0
            ) = 0
            THEN p.unit_price 
            ELSE 0 
          END
        ), 0) as total_value
        FROM products p 
        WHERE p.organization_id = ?
      `, [organizationId, organizationId]);
      
      const outOfStockValueRow = outOfStockValueRaw.rows?.[0] || outOfStockValueRaw[0] || { total_value: 0 };
      const outOfStockValue = outOfStockValueRow.total_value || 0;

      // Délai de livraison moyen - calculer en jours
      const averageDeliveryTimeRaw = await fastify.db.raw(
        fastify.db.client.config.client === 'better-sqlite3'
          ? `SELECT COALESCE(ROUND(AVG(julianday(updated_at) - julianday(created_at)), 1), 0) as days FROM purchases WHERE organization_id = ? AND updated_at IS NOT NULL`
          : `SELECT COALESCE(ROUND(AVG(EXTRACT(EPOCH FROM (updated_at - created_at)) / 86400)::numeric, 1), 0) as days FROM purchases WHERE organization_id = ? AND updated_at IS NOT NULL`,
        [organizationId]
      );

      const averageDeliveryTimeRow = averageDeliveryTimeRaw.rows?.[0] || averageDeliveryTimeRaw[0] || { days: 0 };
      const averageDeliveryTime = Number(averageDeliveryTimeRow.days || 0);

      // Rotation des stocks (quantités sorties / quantités entrantes annuelles)
      const stockTurnoverRaw = await fastify.db.raw(
        fastify.db.client.config.client === 'better-sqlite3'
          ? `SELECT COALESCE(CASE WHEN SUM(CASE WHEN operation = 'IN' THEN quantity ELSE 0 END) > 0 THEN ROUND(CAST(SUM(CASE WHEN operation = 'OUT' THEN quantity ELSE 0 END) AS REAL) / NULLIF(SUM(CASE WHEN operation = 'IN' THEN quantity ELSE 0 END), 0), 2) ELSE 0 END, 0) as turnover FROM stock_entries WHERE organization_id = ? AND strftime('%Y', created_at) = strftime('%Y', 'now')`
          : `SELECT COALESCE(CASE WHEN SUM(CASE WHEN operation = 'IN' THEN quantity ELSE 0 END) > 0 THEN ROUND((SUM(CASE WHEN operation = 'OUT' THEN quantity ELSE 0 END)::numeric / SUM(CASE WHEN operation = 'IN' THEN quantity ELSE 0 END)), 2) ELSE 0 END, 0) as turnover FROM stock_entries WHERE organization_id = ? AND extract(year from created_at) = extract(year from now())`,
        [organizationId]
      );

      const stockTurnoverRow = stockTurnoverRaw.rows?.[0] || stockTurnoverRaw[0] || { turnover: 0 };
      const stockTurnover = Number(stockTurnoverRow.turnover || 0);

      // Graphiques existants
      const stockTrendRaw = await fastify.db("stock_entries")
        .where("organization_id", organizationId)
        .select(
          isSqlite
            ? fastify.db.raw(`strftime('%Y-%m', created_at) as month`)
            : fastify.db.raw(`to_char("created_at", 'YYYY-MM') as month`),
          fastify.db.raw(`SUM(CASE WHEN operation = 'IN' THEN quantity ELSE -quantity END) as total`)
        )
        .modify(function(qb) {
          if (isSqlite) {
            qb.groupByRaw("strftime('%Y-%m', created_at)").orderBy("month", "asc");
          } else {
            qb.groupByRaw("to_char(created_at, 'YYYY-MM')").orderByRaw("to_char(created_at, 'YYYY-MM') asc");
          }
        });

      const stockTrend = stockTrendRaw.map((r) => ({
        month: r.month,
        total: Number(r.total || 0)
      }));

      const purchasesByMonthRaw = await fastify.db("purchases")
        .where("organization_id", organizationId)
        .select(
          isSqlite
            ? fastify.db.raw(`strftime('%Y-%m', created_at) as month`)
            : fastify.db.raw(`to_char("created_at", 'YYYY-MM') as month`),
          fastify.db.raw("SUM(total_amount) as total")
        )
        .modify(function(qb) {
          if (isSqlite) {
            qb.groupByRaw("strftime('%Y-%m', created_at)").orderBy("month", "asc");
          } else {
            qb.groupByRaw("to_char(created_at, 'YYYY-MM')").orderByRaw("to_char(created_at, 'YYYY-MM') asc");
          }
        });

      const purchasesByMonth = purchasesByMonthRaw.map((r) => ({
        month: r.month,
        total: Number(r.total || 0)
      }));

      // Nouveaux graphiques
      const alertsByType = await fastify.db("alerts")
        .where("organization_id", organizationId)
        .select("type")
        .count("* as count")
        .groupBy("type")
        .orderBy("count", "desc");

      const documentsByType = await fastify.db("documents")
        .where("organization_id", organizationId)
        .select("type")
        .count("* as count")
        .groupBy("type")
        .orderBy("count", "desc");

      const paymentsTrendRaw = await fastify.db("payments")
        .where("organization_id", organizationId)
        .select(
          isSqlite
            ? fastify.db.raw(`strftime('%Y-%m', paid_at) as month`)
            : fastify.db.raw(`to_char("paid_at", 'YYYY-MM') as month`),
          fastify.db.raw("SUM(amount) as total")
        )
        .modify(function(qb) {
          if (isSqlite) {
            qb.groupByRaw("strftime('%Y-%m', paid_at)").orderBy("month", "asc");
          } else {
            qb.groupByRaw("to_char(paid_at, 'YYYY-MM')").orderByRaw("to_char(paid_at, 'YYYY-MM') asc");
          }
        });

      const paymentsTrend = paymentsTrendRaw.map((r) => ({
        month: r.month,
        total: Number(r.total || 0)
      }));

      const topSuppliers = await fastify.db("purchases")
        .join("suppliers", "purchases.supplier_id", "suppliers.id")
        .where("purchases.organization_id", organizationId)
        .whereIn("purchases.status", ["RECEIVED", "PARTIALLY_RECEIVED"])
        .select("suppliers.name")
        .sum("purchases.total_amount as total")
        .groupBy("suppliers.id", "suppliers.name")
        .orderBy("total", "desc")
        .limit(5);

      // Données récentes
      const recentAlerts = await fastify.db("alerts")
        .where("organization_id", organizationId)
        .orderBy("created_at", "desc")
        .limit(5)
        .select("id", "type", "message", "priority", "status", "created_at");

      const recentPurchases = await fastify.db("purchases")
        .join("suppliers", "purchases.supplier_id", "suppliers.id")
        .where("purchases.organization_id", organizationId)
        .orderBy("purchases.created_at", "desc")
        .limit(5)
        .select(
          "purchases.id",
          "purchases.reference",
          "purchases.status",
          "purchases.total_amount",
          "suppliers.name as supplier_name",
          "purchases.created_at"
        );

      const recentDocuments = await fastify.db("documents")
        .where("organization_id", organizationId)
        .orderBy("created_at", "desc")
        .limit(5)
        .select("id", "file_name", "type", "created_at");

        return {
          cards: {
            totalProducts: Number(productsTotal.count || 0),
            totalStock: Number(stockTotal || 0),
            pendingPurchases: Number(pendingPurchases.count || 0),
            paymentsThisMonth: Number(paymentsThisMonth.total || 0),
            pendingPurchaseRequests: Number(pendingPurchaseRequests.count || 0),
            activeAlerts: Number(activeAlerts.count || 0),
            documentsTotal: Number(documentsTotal.count || 0),
            totalSuppliers: Number(totalSuppliers.count || 0),
            totalProjects: Number(totalProjects.count || 0),
            activeBudgets: Number(activeBudgets.count || 0),
            totalUsers: Number(totalUsers.count || 0),
            lowStockProducts: Number(lowStockProducts.count || 0),
            deliveryRate: deliveryRate,
            totalStockValue: Number(totalStockValue || 0),
            totalPurchaseCost: Number(totalPurchaseCost.total || 0),
            outOfStockValue: Number(outOfStockValue || 0),
            averageDeliveryTime: Number(averageDeliveryTime || 0),
            stockTurnover: Number(stockTurnover || 0)
          },
          charts: {
            stockTrend,
            purchasesByMonth,
            alertsByType,
            documentsByType,
            paymentsTrend,
            topSuppliers
          },
          recent: {
            alerts: recentAlerts,
            purchases: recentPurchases,
            documents: recentDocuments
          }
        };
      } catch (error) {
        request.log.error({ err: error }, "dashboard/metrics failed, returning safe defaults");
        return {
          cards: {
            totalProducts: 0,
            totalStock: 0,
            pendingPurchases: 0,
            paymentsThisMonth: 0,
            pendingPurchaseRequests: 0,
            activeAlerts: 0,
            documentsTotal: 0,
            totalSuppliers: 0,
            totalProjects: 0,
            activeBudgets: 0,
            totalUsers: 0,
            lowStockProducts: 0,
            deliveryRate: 0,
            totalStockValue: 0,
            totalPurchaseCost: 0,
            outOfStockValue: 0,
            averageDeliveryTime: 0,
            stockTurnover: 0
          },
          charts: {
            stockTrend: [],
            purchasesByMonth: [],
            alertsByType: [],
            documentsByType: [],
            paymentsTrend: [],
            topSuppliers: []
          },
          recent: {
            alerts: [],
            purchases: [],
            documents: []
          }
        };
      }
    }
  );
}

module.exports = dashboardRoutes;
