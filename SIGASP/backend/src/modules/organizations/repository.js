/**
 * Repository layer for organizations.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

const { AppError } = require('../../common/errors');

class OrganizationRepository {
  constructor(db) {
    this.db = db;
  }

/**
 * Recherche un enregistrement du module Organizations par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Organizations par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
  async findAll() {
    return this.db('organizations')
      .select('*')
      .orderBy('created_at', 'desc');
  }

/**
 * Recherche un enregistrement du module Organizations par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Organizations par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
  async findById(id, executor = this.db) {
    const organization = await executor('organizations')
      .where({ id })
      .first();

    if (!organization) {
      throw new AppError('Organisation non trouvée', 404);
    }

    return organization;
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
  async create(data, executor = this.db) {
    const [result] = await executor('organizations')
      .insert(data)
      .returning('id');

    const id = result && typeof result === 'object' ? result.id : result;
    return this.findById(id, executor);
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
  async update(id, data) {
    const updated = await this.db('organizations')
      .where({ id })
      .update({ ...data, updated_at: this.db.fn.now() })
      .returning('*');

    if (!updated.length) {
      throw new AppError('Organisation non trouvée', 404);
    }

    return updated[0];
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
  async delete(id) {
    const deleted = await this.db('organizations')
      .where({ id })
      .del();

    if (!deleted) {
      throw new AppError('Organisation non trouvée', 404);
    }

    return { message: 'Organisation supprimée avec succès' };
  }

/**
 * Recherche un enregistrement du module Organizations par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Organizations par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
  async findByUserId(userId) {
    const user = await this.db('users')
      .where({ id: userId })
      .select('organization_id')
      .first();

    if (!user || !user.organization_id) {
      throw new AppError('Utilisateur non associé à une organisation', 403);
    }

    return this.findById(user.organization_id);
  }
}

module.exports = OrganizationRepository;