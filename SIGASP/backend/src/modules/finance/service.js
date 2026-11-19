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
    async getSummary(organizationId, query = {}) {
      if (!organizationId) {
        throw createError("Organisation non fournie", 400);
      }

      const filters = validate(financeSummarySchema, query);
      const totals = await financeRepository.getPaymentTotals(organizationId, filters);
      const budgets = await financeRepository.getBudgetOverview(organizationId);
      const recentPayments = await financeRepository.getRecentPayments(organizationId);
      const cashFlow = await financeRepository.getPaymentTrend(organizationId, filters);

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
    async getMetrics(organizationId, query = {}) {
      if (!organizationId) {
        throw createError("Organisation non fournie", 400);
      }

      const filters = validate(metricsSchema, query);
      const metrics = await financeRepository.getFinancialMetrics(organizationId, filters);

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
    async getCashFlowProjection(organizationId, query = {}) {
      if (!organizationId) {
        throw createError("Organisation non fournie", 400);
      }

      const { months } = validate(projectionSchema, query);
      const projection = await financeRepository.getCashFlowProjection(organizationId, months);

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
    async getAlerts(organizationId) {
      if (!organizationId) {
        throw createError("Organisation non fournie", 400);
      }

      const alerts = await financeRepository.getFinancialAlerts(organizationId);

      return {
        alerts,
        count: alerts.length,
        generatedAt: new Date().toISOString()
      };
    }
  };
}

module.exports = buildFinanceService;
