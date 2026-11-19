/**
 * Service layer for stock-disposal.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const { StockDisposalRepository } = require("./repository");
const { createError } = require("../../common/errors");

class StockDisposalService {
  constructor(db) {
    this.repository = new StockDisposalRepository(db);
  }

/**
 * Crée un nouvel enregistrement dans le module Stock Disposal.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Stock Disposal.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
  async createDisposal(disposalData, organizationId) {
    try {
      return await this.repository.create({
        ...disposalData,
        organization_id: organizationId
      });
    } catch (error) {
      if (error.code === "23505") {
        throw createError(409, "Disposal already exists");
      }
      throw error;
    }
  }

/**
 * Retourne un enregistrement du module Stock Disposal par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Stock Disposal par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getDisposalById(id, organizationId) {
    const disposal = await this.repository.findById(id, organizationId);

    if (!disposal) {
      throw createError(404, "Stock disposal not found");
    }

    return disposal;
  }

/**
 * Liste les enregistrements du module Stock Disposal.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Stock Disposal.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
  async listDisposals(organizationId, filters = {}) {
    return await this.repository.findByOrganization(organizationId, filters);
  }

/**
 * Met à jour un enregistrement existant du module Stock Disposal.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Stock Disposal.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
  async updateDisposal(id, updateData, organizationId) {
    await this.getDisposalById(id, organizationId);

    try {
      return await this.repository.update(id, updateData, organizationId);
    } catch (error) {
      if (error.code === "23505") {
        throw createError(409, "Disposal update conflicts with existing data");
      }
      throw error;
    }
  }

/**
 * Supprime ou marque comme supprimé un enregistrement du module Stock Disposal.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Stock Disposal.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
  async deleteDisposal(id, organizationId) {
    await this.getDisposalById(id, organizationId);
    await this.repository.delete(id, organizationId);
  }
}

module.exports = { StockDisposalService };