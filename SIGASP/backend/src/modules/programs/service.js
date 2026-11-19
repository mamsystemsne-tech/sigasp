/**
 * Service layer for programs.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const ProgramRepository = require('./repository');
const { AppError } = require('../../common/errors');

const VALID_STATUSES = ['PLANNED', 'ACTIVE', 'COMPLETED', 'CANCELLED'];

class ProgramService {
  constructor(db) {
    this.repository = new ProgramRepository(db);
  }

/**
 * Liste les enregistrements du module Programs.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Programs.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
  async listPrograms(organizationId) {
    return this.repository.findAll(organizationId);
  }

/**
 * Retourne un enregistrement du module Programs par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Programs par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getProgramById(id, organizationId) {
    return this.repository.findById(id, organizationId);
  }

/**
 * Crée un nouvel enregistrement dans le module Programs.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Programs.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
  async createProgram(organizationId, data, tenantId) {
    this.validateProgramData(data);

    return this.repository.create({
      ...data,
      organization_id: organizationId,
      tenant_id: tenantId,
      status: data.status || 'PLANNED'
    });
  }

/**
 * Met à jour un enregistrement existant du module Programs.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Programs.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
  async updateProgram(id, organizationId, data) {
    this.validateProgramData(data, false);

    return this.repository.update(id, organizationId, data);
  }

/**
 * Supprime ou marque comme supprimé un enregistrement du module Programs.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Programs.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
  async deleteProgram(id, organizationId) {
    return this.repository.delete(id, organizationId);
  }

  validateProgramData(data, isCreation = true) {
    if (isCreation && !data.name) {
      throw new AppError('Le nom du programme est requis', 400);
    }

    if (data.name && data.name.length > 255) {
      throw new AppError('Le nom du programme ne peut pas dépasser 255 caractères', 400);
    }

    if (data.description && data.description.length > 2000) {
      throw new AppError('La description ne peut pas dépasser 2000 caractères', 400);
    }

    if (data.status && !VALID_STATUSES.includes(data.status)) {
      throw new AppError('Statut de programme invalide', 400);
    }

    if (data.start_date && data.end_date && new Date(data.start_date) > new Date(data.end_date)) {
      throw new AppError('La date de début doit être antérieure à la date de fin', 400);
    }
  }
}

module.exports = ProgramService;
