/**
 * Service layer for program-activities.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const ProgramActivityRepository = require('./repository');
const { AppError } = require('../../common/errors');

const VALID_STATUSES = ['PLANNED', 'ACTIVE', 'COMPLETED', 'CANCELLED'];

class ProgramActivityService {
  constructor(db) {
    this.repository = new ProgramActivityRepository(db);
  }

/**
 * Liste les enregistrements du module Program Activities.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Program Activities.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
  async listActivities(organizationId, programId) {
    return this.repository.findAll(organizationId, programId);
  }

/**
 * Retourne un enregistrement du module Program Activities par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Program Activities par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getActivityById(id, organizationId) {
    return this.repository.findById(id, organizationId);
  }

/**
 * Crée un nouvel enregistrement dans le module Program Activities.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Program Activities.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
  async createActivity(organizationId, data) {
    this.validateActivityData(data);
    return this.repository.create({ ...data, organization_id: organizationId });
  }

/**
 * Met à jour un enregistrement existant du module Program Activities.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Program Activities.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
  async updateActivity(id, organizationId, data) {
    this.validateActivityData(data, false);
    return this.repository.update(id, organizationId, data);
  }

/**
 * Supprime ou marque comme supprimé un enregistrement du module Program Activities.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Program Activities.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
  async deleteActivity(id, organizationId) {
    return this.repository.delete(id, organizationId);
  }

  validateActivityData(data, isCreation = true) {
    if (isCreation && !data.name) throw new AppError('Le nom de l\'activité est requis', 400);
    if (data.name && data.name.length > 255) throw new AppError('Le nom ne peut pas dépasser 255 caractères', 400);
    if (data.status && !VALID_STATUSES.includes(data.status)) throw new AppError('Statut invalide', 400);
    if (data.start_date && data.end_date && new Date(data.start_date) > new Date(data.end_date)) {
      throw new AppError('La date de début doit être antérieure à la date de fin', 400);
    }
  }
}

module.exports = ProgramActivityService;
