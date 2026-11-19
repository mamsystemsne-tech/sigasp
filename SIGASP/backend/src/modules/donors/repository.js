/**
 * Repository layer for donors.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

const { AppError } = require('../../common/errors');

class DonorRepository {
  constructor(db) {
    this.db = db;
  }

/**
 * Recherche un enregistrement du module Donors par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Donors par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
  async findAll(organizationId) {
    return this.db('donors')
      .where({ organization_id: organizationId })
      .select('*')
      .orderBy('created_at', 'desc');
  }

/**
 * Recherche un enregistrement du module Donors par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Donors par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
  async findById(id, organizationId) {
    const donor = await this.db('donors')
      .where({ id, organization_id: organizationId })
      .first();

    if (!donor) {
      throw new AppError('Donateur non trouvé', 404);
    }

    return donor;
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
  async create(data) {
    const [id] = await this.db('donors')
      .insert(data)
      .returning('id');

    return this.findById(id, data.organization_id);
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
  async update(id, organizationId, data) {
    const updated = await this.db('donors')
      .where({ id, organization_id: organizationId })
      .update({ ...data, updated_at: this.db.fn.now() })
      .returning('*');

    if (!updated || !updated.length) {
      throw new AppError('Donateur non trouvé', 404);
    }

    return updated[0];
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
  async delete(id, organizationId) {
    const deleted = await this.db('donors')
      .where({ id, organization_id: organizationId })
      .del();

    if (!deleted) {
      throw new AppError('Donateur non trouvé', 404);
    }

    return { message: 'Donateur supprimé avec succès' };
  }
}

module.exports = DonorRepository;
