/**
 * Service layer for projects.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const ProjectRepository = require('./repository');
const { AppError } = require('../../common/errors');

class ProjectService {
  constructor(db) {
    this.repository = new ProjectRepository(db);
  }

/**
 * Retourne un enregistrement du module Projects par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Projects par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getAllProjects(organizationId) {
    return this.repository.findAll(organizationId);
  }

/**
 * Retourne un enregistrement du module Projects par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Projects par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getProjectById(id, organizationId) {
    return this.repository.findById(id, organizationId);
  }

/**
 * Crée un nouvel enregistrement dans le module Projects.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Projects.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
  async createProject(organizationId, data) {
    this.validateProjectData(data);

    return this.repository.create({
      ...data,
      organization_id: organizationId,
      status: data.status || 'ACTIVE'
    });
  }

/**
 * Met à jour un enregistrement existant du module Projects.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Projects.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
  async updateProject(id, organizationId, data) {
    this.validateProjectData(data, false);

    return this.repository.update(id, organizationId, data);
  }

/**
 * Supprime ou marque comme supprimé un enregistrement du module Projects.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Projects.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
  async deleteProject(id, organizationId) {
    // Vérifier s'il y a des demandes d'achat liées
    const requestsCount = await this.repository.db('purchase_requests')
      .where({ project_id: id, organization_id: organizationId })
      .count('id as count')
      .first();

    if (requestsCount.count > 0) {
      throw new AppError('Impossible de supprimer un projet qui contient des demandes d\'achat', 400);
    }

    return this.repository.delete(id, organizationId);
  }

  validateProjectData(data, isCreation = true) {
    if (isCreation && !data.name) {
      throw new AppError('Le nom du projet est requis', 400);
    }

    if (data.name && data.name.length > 255) {
      throw new AppError('Le nom du projet ne peut pas dépasser 255 caractères', 400);
    }

    if (data.description && data.description.length > 1000) {
      throw new AppError('La description ne peut pas dépasser 1000 caractères', 400);
    }

    const validStatuses = ['ACTIVE', 'COMPLETED', 'CANCELLED'];
    if (data.status && !validStatuses.includes(data.status)) {
      throw new AppError('Statut de projet invalide', 400);
    }
  }
}

module.exports = ProjectService;