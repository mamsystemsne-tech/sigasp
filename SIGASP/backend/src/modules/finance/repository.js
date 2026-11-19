/**
 * Repository layer for finance.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildFinanceRepository(db) {
  return {
/**
 * Retourne un enregistrement du module Finance par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Finance par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getPaymentTotals(organizationId, filters = {}) {
      const query = db("payments").where({ organization_id: organizationId });

      if (filters.startDate) {
        query.andWhere("paid_at", ">=", filters.startDate);
      }

      if (filters.endDate) {
        query.andWhere("paid_at", "<=", filters.endDate);
      }

      const [totals] = await query
        .clone()
        .sum({ totalAmount: "amount" })
        .sum({ completedAmount: db.raw("CASE WHEN status = 'COMPLETED' THEN amount ELSE 0 END") })
        .sum({ pendingAmount: db.raw("CASE WHEN status = 'PENDING' THEN amount ELSE 0 END") })
        .sum({ cancelledAmount: db.raw("CASE WHEN status = 'CANCELLED' THEN amount ELSE 0 END") })
        .count({ paymentsCount: "id" });

      return {
        totalAmount: Number(totals.totalamount || totals.totalAmount || 0),
        completedAmount: Number(totals.completedamount || totals.completedAmount || 0),
        pendingAmount: Number(totals.pendingamount || totals.pendingAmount || 0),
        cancelledAmount: Number(totals.cancelledamount || totals.cancelledAmount || 0),
        paymentsCount: Number(totals.paymentscount || totals.paymentsCount || 0)
      };
    },

/**
 * Retourne un enregistrement du module Finance par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Finance par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getBudgetOverview(organizationId) {
      const budgets = await db("budgets")
        .where({ organization_id: organizationId })
        .select(
          "id",
          "name",
          "category",
          "total_amount as allocatedAmount",
          "spent_amount as spentAmount",
          "period_start as periodStart",
          "period_end as periodEnd",
          "created_at as createdAt"
        )
        .orderBy("created_at", "desc");

      return budgets.map((budget) => ({
        ...budget,
        allocatedAmount: Number(budget.allocatedAmount || 0),
        spentAmount: Number(budget.spentAmount || 0),
        remainingAmount: Number((budget.allocatedAmount || 0) - (budget.spentAmount || 0))
      }));
    },

/**
 * Retourne un enregistrement du module Finance par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Finance par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getRecentPayments(organizationId, limit = 5) {
      return db("payments")
        .where({ organization_id: organizationId })
        .select(
          "id",
          "reference",
          "purchase_id as purchaseId",
          "amount",
          "method",
          "status",
          "paid_at as paidAt",
          "notes",
          "created_at as createdAt"
        )
        .orderBy("created_at", "desc")
        .limit(limit);
    },

/**
 * Retourne un enregistrement du module Finance par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Finance par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getPaymentTrend(organizationId, filters = {}) {
      const query = db("payments")
        .where({ organization_id: organizationId })
        .whereNotNull("paid_at")
        .orderBy("paid_at", "asc");

      if (filters.startDate) {
        query.andWhere("paid_at", ">=", filters.startDate);
      }

      if (filters.endDate) {
        query.andWhere("paid_at", "<=", filters.endDate);
      }

      const rows = await query.select("paid_at as paidAt", "amount");
      const trend = {};

      for (const row of rows) {
        if (!row.paidAt) {
          continue;
        }

        const month = String(row.paidAt).slice(0, 7);
        trend[month] = (trend[month] || 0) + Number(row.amount || 0);
      }

      return Object.entries(trend)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, total]) => ({ month, total }));
    },

/**
 * Retourne un enregistrement du module Finance par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Finance par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getFinancialMetrics(organizationId, filters = {}) {
      const startDate = filters.startDate || new Date(new Date().getFullYear(), new Date().getMonth() - 3, 1).toISOString().slice(0, 10);
      const endDate = filters.endDate || new Date().toISOString().slice(0, 10);

      // Revenus (paiements reçus)
      const [revenues] = await db("payments")
        .where({ organization_id: organizationId, status: "COMPLETED" })
        .andWhere("paid_at", ">=", startDate)
        .andWhere("paid_at", "<=", endDate)
        .sum({ total: "amount" });

      // Dépenses (achats)
      const [expenses] = await db("purchases")
        .where({ organization_id: organizationId })
        .andWhere("created_at", ">=", startDate)
        .andWhere("created_at", "<=", endDate)
        .sum({ total: "total_amount" });

      // Budgets actifs
      const budgets = await this.getBudgetOverview(organizationId);
      const totalBudget = budgets.reduce((sum, b) => sum + b.allocatedAmount, 0);
      const totalSpent = budgets.reduce((sum, b) => sum + b.spentAmount, 0);

      // Calcul des métriques
      const revenue = Number(revenues.total || 0);
      const expense = Number(expenses.total || 0);
      const profit = revenue - expense;
      const profitMargin = revenue > 0 ? (profit / revenue) * 100 : 0;
      const budgetUtilization = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

      return {
        period: { startDate, endDate },
        revenue,
        expense,
        profit,
        profitMargin: Math.round(profitMargin * 100) / 100,
        budgetUtilization: Math.round(budgetUtilization * 100) / 100,
        totalBudget,
        totalSpent,
        budgetRemaining: totalBudget - totalSpent
      };
    },

/**
 * Retourne un enregistrement du module Finance par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Finance par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getCashFlowProjection(organizationId, months = 6) {
      const now = new Date();
      const projections = [];

      for (let i = 0; i < months; i++) {
        const month = new Date(now.getFullYear(), now.getMonth() + i, 1);
        const monthStr = month.toISOString().slice(0, 7);

        // Paiements entrants prévus (basé sur historique)
        const [incoming] = await db("payments")
          .where({ organization_id: organizationId, status: "COMPLETED" })
          .andWhereRaw("EXTRACT(YEAR FROM paid_at) = ?", [month.getFullYear()])
          .andWhereRaw("EXTRACT(MONTH FROM paid_at) = ?", [month.getMonth() + 1])
          .sum({ total: "amount" });

        // Dépenses sortantes (achats)
        const [outgoing] = await db("purchases")
          .where({ organization_id: organizationId })
          .andWhereRaw("EXTRACT(YEAR FROM created_at) = ?", [month.getFullYear()])
          .andWhereRaw("EXTRACT(MONTH FROM created_at) = ?", [month.getMonth() + 1])
          .sum({ total: "total_amount" });

        projections.push({
          month: monthStr,
          incoming: Number(incoming.total || 0),
          outgoing: Number(outgoing.total || 0),
          net: Number(incoming.total || 0) - Number(outgoing.total || 0)
        });
      }

      return projections;
    },

/**
 * Retourne un enregistrement du module Finance par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Finance par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getFinancialAlerts(organizationId) {
      const alerts = [];

      // Alertes de dépassement budgétaire
      const budgets = await this.getBudgetOverview(organizationId);
      for (const budget of budgets) {
        const utilization = budget.allocatedAmount > 0 ? (budget.spentAmount / budget.allocatedAmount) * 100 : 0;
        if (utilization > 90) {
          alerts.push({
            type: "BUDGET_CRITICAL",
            severity: "HIGH",
            title: `Budget critique : ${budget.name}`,
            message: `${budget.spentAmount}€ dépensés sur ${budget.allocatedAmount}€ (${Math.round(utilization)}%)`,
            data: budget
          });
        } else if (utilization > 75) {
          alerts.push({
            type: "BUDGET_WARNING",
            severity: "MEDIUM",
            title: `Budget élevé : ${budget.name}`,
            message: `${budget.spentAmount}€ dépensés sur ${budget.allocatedAmount}€ (${Math.round(utilization)}%)`,
            data: budget
          });
        }
      }

      // Alertes de trésorerie
      const metrics = await this.getFinancialMetrics(organizationId);
      if (metrics.profit < 0) {
        alerts.push({
          type: "NEGATIVE_PROFIT",
          severity: "HIGH",
          title: "Pertes financières",
          message: `Pertes de ${Math.abs(metrics.profit)}€ sur la période`,
          data: metrics
        });
      }

      return alerts;
    }
  };
}

module.exports = buildFinanceRepository;
