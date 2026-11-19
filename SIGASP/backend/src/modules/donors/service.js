/**
 * Service layer for donors.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const DonorRepository = require('./repository');
const { AppError } = require('../../common/errors');

const VALID_TYPES = ['GOVERNMENT', 'UN_AGENCY', 'NGO', 'PRIVATE', 'FOUNDATION', 'OTHER'];
const VALID_STATUS = ['ACTIVE', 'INACTIVE', 'SUSPENDED'];

class DonorService {
  constructor(db) {
    this.repository = new DonorRepository(db);
  }

/**
 * Liste les enregistrements du module Donors.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Donors.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
  async listDonors(organizationId) {
    return this.repository.findAll(organizationId);
  }

/**
 * Retourne un enregistrement du module Donors par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Donors par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getDonorById(id, organizationId) {
    return this.repository.findById(id, organizationId);
  }

/**
 * Crée un nouvel enregistrement dans le module Donors.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Donors.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
  async createDonor(organizationId, data) {
    this.validateDonorData(data);
    return this.repository.create({
      ...data,
      organization_id: organizationId,
      status: data.status || 'ACTIVE'
    });
  }

/**
 * Met à jour un enregistrement existant du module Donors.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Donors.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
  async updateDonor(id, organizationId, data) {
    this.validateDonorData(data, false);
    return this.repository.update(id, organizationId, data);
  }

/**
 * Supprime ou marque comme supprimé un enregistrement du module Donors.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Donors.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
  async deleteDonor(id, organizationId) {
    return this.repository.delete(id, organizationId);
  }

  validateDonorData(data, isCreation = true) {
    if (isCreation && !data.name) {
      throw new AppError('Le nom du donateur est requis', 400);
    }

    if (data.name && data.name.length > 255) {
      throw new AppError('Le nom du donateur ne peut pas dépasser 255 caractères', 400);
    }

    if (data.type && !VALID_TYPES.includes(data.type)) {
      throw new AppError('Type de donateur invalide', 400);
    }

    if (data.status && !VALID_STATUS.includes(data.status)) {
      throw new AppError('Statut de donateur invalide', 400);
    }

    if (data.website && data.website.length > 255) {
      throw new AppError('L’URL du site ne peut pas dépasser 255 caractères', 400);
    }

    if (data.contact_email && data.contact_email.length > 255) {
      throw new AppError('L’email de contact ne peut pas dépasser 255 caractères', 400);
    }

    if (data.contact_phone && data.contact_phone.length > 50) {
      throw new AppError('Le téléphone de contact ne peut pas dépasser 50 caractères', 400);
    }
  }
}

module.exports = DonorService;
