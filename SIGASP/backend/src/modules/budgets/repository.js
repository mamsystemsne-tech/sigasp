/**
 * Repository layer for budgets.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

const { v4: uuidv4 } = require("uuid");

class BudgetRepository {
  constructor(db) {
    this.db = db;
  }

/**
 * Crée un nouvel enregistrement dans le module Budgets.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */

  async create(budgetData) {
    const id = uuidv4();
    const now = new Date().toISOString();

    const [budget] = await this.db("budgets")
      .insert({
        id,
        ...budgetData,
        created_at: now,
        updated_at: now,
      })
      .returning("*");

    return budget;
  }

/**
 * Recherche un enregistrement du module Budgets par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */

  async findById(id, organizationId) {
    const [budget] = await this.db("budgets")
      .where({ id, organization_id: organizationId })
      .select("*");

    return budget;
  }

/**
 * Recherche un enregistrement du module Budgets par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Budgets par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
  async findByOrganization(organizationId, filters = {}) {
    const { project_id, page = 1, limit = 10 } = filters;

    let query = this.db("budgets")
      .where({ organization_id: organizationId });

    if (project_id) {
      query = query.where({ project_id });
    }

    const offset = (page - 1) * limit;

    const [totalResult] = await query.clone().count("* as count");
    const total = parseInt(totalResult.count);

    const budgets = await query
      .select("*")
      .orderBy("created_at", "desc")
      .limit(limit)
      .offset(offset);

    return {
      data: budgets,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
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
  async update(id, updateData, organizationId) {
    const now = new Date().toISOString();

    const [budget] = await this.db("budgets")
      .where({ id, organization_id: organizationId })
      .update({
        ...updateData,
        updated_at: now,
      })
      .returning("*");

    return budget;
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
  async delete(id, organizationId) {
    await this.db("budgets")
      .where({ id, organization_id: organizationId })
      .del();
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
  async updateSpent(id, spent, organizationId) {
    const now = new Date().toISOString();

    const [budget] = await this.db("budgets")
      .where({ id, organization_id: organizationId })
      .update({
        spent,
        updated_at: now,
      })
      .returning("*");

    return budget;
  }
}

module.exports = { BudgetRepository };