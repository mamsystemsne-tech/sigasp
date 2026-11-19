/**
 * Service layer for organizations.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const OrganizationRepository = require('./repository');
const { AppError } = require('../../common/errors');

class OrganizationService {
  constructor(db) {
    this.repository = new OrganizationRepository(db);
  }

/**
 * Retourne un enregistrement du module Organizations par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Organizations par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getAllOrganizations() {
    return this.repository.findAll();
  }

/**
 * Retourne un enregistrement du module Organizations par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Organizations par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getOrganizationById(id) {
    return this.repository.findById(id);
  }

/**
 * Crée un nouvel enregistrement dans le module Organizations.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Organizations.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
  async createOrganization(data, executor) {
    // Validation des données
    this.validateOrganizationData(data);

    return this.repository.create({
      ...data,
      subscription_status: data.subscription_status || 'ACTIVE',
      plan: data.plan || 'BASIC'
    }, executor);
  }

/**
 * Met à jour un enregistrement existant du module Organizations.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Organizations.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
  async updateOrganization(id, data) {
    this.validateOrganizationData(data, false);

    return this.repository.update(id, data);
  }

/**
 * Supprime ou marque comme supprimé un enregistrement du module Organizations.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Organizations.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
  async deleteOrganization(id) {
    // Vérifier s'il reste des utilisateurs dans l'organisation
    const usersCount = await this.repository.db('users').where({ organization_id: id }).count('id as count').first();
    if (usersCount.count > 0) {
      throw new AppError('Impossible de supprimer une organisation qui contient encore des utilisateurs', 400);
    }

    return this.repository.delete(id);
  }

/**
 * Retourne un enregistrement du module Organizations par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Organizations par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getCurrentOrganization(userId) {
    return this.repository.findByUserId(userId);
  }

  validateOrganizationData(data, isCreation = true) {
    if (isCreation && !data.name) {
      throw new AppError('Le nom de l\'organisation est requis', 400);
    }

    if (data.name && data.name.length > 255) {
      throw new AppError('Le nom de l\'organisation ne peut pas dépasser 255 caractères', 400);
    }

    if (data.country && data.country.length > 100) {
      throw new AppError('Le pays ne peut pas dépasser 100 caractères', 400);
    }

    const validPlans = ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE'];
    if (data.plan && !validPlans.includes(data.plan)) {
      throw new AppError('Plan invalide', 400);
    }

    const validStatuses = ['ACTIVE', 'TRIAL', 'SUSPENDED', 'CANCELLED'];
    if (data.subscription_status && !validStatuses.includes(data.subscription_status)) {
      throw new AppError('Statut d\'abonnement invalide', 400);
    }
  }
}

module.exports = OrganizationService;