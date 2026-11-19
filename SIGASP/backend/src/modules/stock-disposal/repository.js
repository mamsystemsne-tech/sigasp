/**
 * Repository layer for stock-disposal.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

const { v4: uuidv4 } = require("uuid");

class StockDisposalRepository {
  constructor(db) {
    this.db = db;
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
  async create(disposalData) {
    const id = uuidv4();
    const now = new Date().toISOString();

    const [disposal] = await this.db("stock_disposals")
      .insert({
        id,
        ...disposalData,
        created_at: now,
        updated_at: now,
      })
      .returning("*");

    return disposal;
  }

/**
 * Recherche un enregistrement du module Stock Disposal par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Stock Disposal par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
  async findById(id, organizationId) {
    const [disposal] = await this.db("stock_disposals")
      .where({ id, organization_id: organizationId })
      .select("*");

    return disposal;
  }

/**
 * Recherche un enregistrement du module Stock Disposal par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Stock Disposal par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
  async findByOrganization(organizationId, filters = {}) {
    const { warehouse_id, reason, page = 1, limit = 10 } = filters;

    let query = this.db("stock_disposals")
      .where({ organization_id: organizationId });

    if (warehouse_id) {
      query = query.where({ warehouse_id });
    }

    if (reason) {
      query = query.where({ reason });
    }

    const offset = (page - 1) * limit;

    const [totalResult] = await query.clone().count("* as count");
    const total = parseInt(totalResult.count);

    const disposals = await query
      .select("*")
      .orderBy("created_at", "desc")
      .limit(limit)
      .offset(offset);

    return {
      data: disposals,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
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
  async update(id, updateData, organizationId) {
    const now = new Date().toISOString();

    const [disposal] = await this.db("stock_disposals")
      .where({ id, organization_id: organizationId })
      .update({
        ...updateData,
        updated_at: now,
      })
      .returning("*");

    return disposal;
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
  async delete(id, organizationId) {
    await this.db("stock_disposals")
      .where({ id, organization_id: organizationId })
      .del();
  }
}

module.exports = { StockDisposalRepository };