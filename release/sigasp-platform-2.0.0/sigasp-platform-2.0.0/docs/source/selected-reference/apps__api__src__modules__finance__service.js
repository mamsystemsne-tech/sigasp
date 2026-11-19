/**
 * Service layer for finance.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const { z } = require("../../common/schemas");
const { createError } = require("../../common/errors");
const { validate } = require("../../common/validation");

const financeSummarySchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide, format attendu AAAA-MM-JJ").optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide, format attendu AAAA-MM-JJ").optional()
});

const metricsSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide, format attendu AAAA-MM-JJ").optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide, format attendu AAAA-MM-JJ").optional()
});

const projectionSchema = z.object({
  months: z.coerce.number().int().min(1).max(24).default(6)
});

function buildFinanceService({ financeRepository }) {
  function assertFinanceScope(organizationId, tenantId) {
    if (!organizationId || !tenantId) {
      throw createError("Contexte tenant et organisation requis", 403, null, "FINANCE_SCOPE_REQUIRED");
    }
  }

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
    async getSummary(organizationId, tenantId, query = {}) {
      assertFinanceScope(organizationId, tenantId);

      const filters = validate(financeSummarySchema, query);
      const totals = await financeRepository.getPaymentTotals(organizationId, tenantId, filters);
      const budgets = await financeRepository.getBudgetOverview(organizationId, tenantId);
      const recentPayments = await financeRepository.getRecentPayments(organizationId, tenantId);
      const cashFlow = await financeRepository.getPaymentTrend(organizationId, tenantId, filters);

      return {
        totals,
        budgetOverview: budgets,
        recentPayments,
        cashFlow,
        generatedAt: new Date().toISOString()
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
    async getMetrics(organizationId, tenantId, query = {}) {
      assertFinanceScope(organizationId, tenantId);

      const filters = validate(metricsSchema, query);
      const metrics = await financeRepository.getFinancialMetrics(organizationId, tenantId, filters);

      return {
        ...metrics,
        generatedAt: new Date().toISOString()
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
    async getCashFlowProjection(organizationId, tenantId, query = {}) {
      assertFinanceScope(organizationId, tenantId);

      const { months } = validate(projectionSchema, query);
      const projection = await financeRepository.getCashFlowProjection(organizationId, tenantId, months);

      return {
        projection,
        months,
        generatedAt: new Date().toISOString()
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
    async getAlerts(organizationId, tenantId) {
      assertFinanceScope(organizationId, tenantId);

      const alerts = await financeRepository.getFinancialAlerts(organizationId, tenantId);

      return {
        alerts,
        count: alerts.length,
        generatedAt: new Date().toISOString()
      };
    }
  };
}

module.exports = buildFinanceService;
