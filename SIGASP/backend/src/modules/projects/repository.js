/**
 * Repository layer for projects.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

const { AppError } = require('../../common/errors');

class ProjectRepository {
  constructor(db) {
    this.db = db;
  }

/**
 * Recherche un enregistrement du module Projects par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Projects par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
  async findAll(organizationId) {
    return this.db('projects')
      .where({ organization_id: organizationId })
      .select('*')
      .orderBy('created_at', 'desc');
  }

/**
 * Recherche un enregistrement du module Projects par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Projects par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
  async findById(id, organizationId) {
    const project = await this.db('projects')
      .where({ id, organization_id: organizationId })
      .first();

    if (!project) {
      throw new AppError('Projet non trouvé', 404);
    }

    return project;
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
  async create(data) {
    const [id] = await this.db('projects')
      .insert(data)
      .returning('id');

    return this.findById(id, data.organization_id);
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
  async update(id, organizationId, data) {
    const updated = await this.db('projects')
      .where({ id, organization_id: organizationId })
      .update({ ...data, updated_at: this.db.fn.now() })
      .returning('*');

    if (!updated.length) {
      throw new AppError('Projet non trouvé', 404);
    }

    return updated[0];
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
  async delete(id, organizationId) {
    const deleted = await this.db('projects')
      .where({ id, organization_id: organizationId })
      .del();

    if (!deleted) {
      throw new AppError('Projet non trouvé', 404);
    }

    return { message: 'Projet supprimé avec succès' };
  }
}

module.exports = ProjectRepository;