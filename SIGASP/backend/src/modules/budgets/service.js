/**
 * Service layer for budgets.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const { BudgetRepository } = require("./repository");
const { createError } = require("../../common/errors");

class BudgetService {
  constructor(db) {
    this.repository = new BudgetRepository(db);
  }

/**
 * Crée un nouvel enregistrement dans le module Budgets.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Budgets.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
  async createBudget(budgetData, organizationId) {
    try {
      // Validate period dates
      const startDate = new Date(budgetData.period_start);
      const endDate = new Date(budgetData.period_end);

      if (startDate >= endDate) {
        throw createError(400, "Period start date must be before end date");
      }

      // Check for overlapping budgets in same category and period - with tenant isolation
      const existingBudgets = await this.repository.db("budgets")
        .where({
          organization_id: organizationId,
          category: budgetData.category,
        })
        .whereRaw("period_start <= ? AND period_end >= ?", [
          budgetData.period_end,
          budgetData.period_start,
        ]);

      if (existingBudgets.length > 0) {
        throw createError(409, "Budget period overlaps with existing budget in same category");
      }

      return await this.repository.create({
        ...budgetData,
        organization_id: organizationId
      });
    } catch (error) {
      if (error.code === "23505") { // Unique constraint violation
        throw createError(409, "Budget already exists");
      }
      throw error;
    }
  }

/**
 * Retourne un enregistrement du module Budgets par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Budgets par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getBudgetById(id, organizationId) {
    const budget = await this.repository.findById(id, organizationId);

    if (!budget) {
      throw createError(404, "Budget not found");
    }

    return budget;
  }

/**
 * Liste les enregistrements du module Budgets.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Budgets.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
  async listBudgets(organizationId, filters = {}) {
    return await this.repository.findByOrganization(organizationId, filters);
  }

/**
 * Met à jour un enregistrement existant du module Budgets.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Budgets.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
  async updateBudget(id, updateData, organizationId) {
    // Check if budget exists
    await this.getBudgetById(id, organizationId);

    // If updating period, validate dates
    if (updateData.period_start || updateData.period_end) {
      const budget = await this.repository.findById(id, organizationId);
      const startDate = new Date(updateData.period_start || budget.period_start);
      const endDate = new Date(updateData.period_end || budget.period_end);

      if (startDate >= endDate) {
        throw createError(400, "Period start date must be before end date");
      }

      // Check for overlapping budgets - with tenant isolation
      const existingBudgets = await this.repository.db("budgets")
        .where({
          organization_id: organizationId,
          category: updateData.category || budget.category,
        })
        .whereNot({ id })
        .whereRaw("period_start <= ? AND period_end >= ?", [
          updateData.period_end || budget.period_end,
          updateData.period_start || budget.period_start,
        ]);

      if (existingBudgets.length > 0) {
        throw createError(409, "Budget period overlaps with existing budget in same category");
      }
    }

    try {
      return await this.repository.update(id, updateData, organizationId);
    } catch (error) {
      if (error.code === "23505") {
        throw createError(409, "Budget update conflicts with existing data");
      }
      throw error;
    }
  }

/**
 * Supprime ou marque comme supprimé un enregistrement du module Budgets.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Budgets.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
  async deleteBudget(id, organizationId) {
    // Check if budget exists
    await this.getBudgetById(id, organizationId);

    await this.repository.delete(id, organizationId);
  }


/**
 * Met à jour un enregistrement existant du module Budgets.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
  async updateBudgetSpent(id, spent, organizationId) {
    return await this.repository.updateSpent(id, spent, organizationId);
  }
}

module.exports = { BudgetService };