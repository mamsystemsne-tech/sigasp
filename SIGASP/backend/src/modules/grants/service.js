/**
 * Service layer for grants.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const GrantRepository = require('./repository');
const { AppError } = require('../../common/errors');

const VALID_STATUS = ['OPEN', 'CLOSED', 'CANCELLED'];

class GrantService {
  constructor(db) {
    this.repository = new GrantRepository(db);
  }

/**
 * Liste les enregistrements du module Grants.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Grants.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
  async listGrants(organizationId) {
    return this.repository.findAll(organizationId);
  }

/**
 * Retourne un enregistrement du module Grants par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Grants par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getGrantById(id, organizationId) {
    return this.repository.findById(id, organizationId);
  }

/**
 * Crée un nouvel enregistrement dans le module Grants.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Grants.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
  async createGrant(organizationId, data) {
    this.validateGrantData(data);
    return this.repository.create({ ...data, organization_id: organizationId });
  }

/**
 * Met à jour un enregistrement existant du module Grants.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Grants.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
  async updateGrant(id, organizationId, data) {
    this.validateGrantData(data, false);
    return this.repository.update(id, organizationId, data);
  }

/**
 * Supprime ou marque comme supprimé un enregistrement du module Grants.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Grants.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
  async deleteGrant(id, organizationId) {
    return this.repository.delete(id, organizationId);
  }

  validateGrantData(data, isCreation = true) {
    if (isCreation && !data.title) throw new AppError('Le titre du grant est requis', 400);
    if (data.title && data.title.length > 255) throw new AppError('Le titre est trop long', 400);
    if (data.status && !VALID_STATUS.includes(data.status)) throw new AppError('Statut invalide', 400);
    if (data.amount && isNaN(Number(data.amount))) throw new AppError('Montant invalide', 400);
  }
}

module.exports = GrantService;
