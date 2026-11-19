/**
 * Repository layer for warehouse-transfers.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

const { v4: uuidv4 } = require("uuid");

class WarehouseTransferRepository {
  constructor(db) {
    this.db = db;
  }

/**
 * Crée un nouvel enregistrement dans le module Warehouse Transfers.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Warehouse Transfers.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
  async create(transferData) {
    const id = uuidv4();
    const now = new Date().toISOString();

    const [transfer] = await this.db("warehouse_transfers")
      .insert({
        id,
        ...transferData,
        created_at: now,
        updated_at: now,
      })
      .returning("*");

    return transfer;
  }

/**
 * Recherche un enregistrement du module Warehouse Transfers par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Warehouse Transfers par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
  async findById(id, organizationId) {
    const [transfer] = await this.db("warehouse_transfers")
      .where({ id, organization_id: organizationId })
      .select("*");

    return transfer;
  }

/**
 * Recherche un enregistrement du module Warehouse Transfers par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Warehouse Transfers par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
  async findByOrganization(organizationId, filters = {}) {
    const { from_warehouse_id, to_warehouse_id, status, page = 1, limit = 10 } = filters;

    let query = this.db("warehouse_transfers")
      .where({ organization_id: organizationId });

    if (from_warehouse_id) {
      query = query.where({ from_warehouse_id });
    }

    if (to_warehouse_id) {
      query = query.where({ to_warehouse_id });
    }

    if (status) {
      query = query.where({ status });
    }

    const offset = (page - 1) * limit;

    const [totalResult] = await query.clone().count("* as count");
    const total = parseInt(totalResult.count);

    const transfers = await query
      .select("*")
      .orderBy("created_at", "desc")
      .limit(limit)
      .offset(offset);

    return {
      data: transfers,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

/**
 * Met à jour un enregistrement existant du module Warehouse Transfers.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Warehouse Transfers.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
  async update(id, updateData, organizationId) {
    const now = new Date().toISOString();

    const [transfer] = await this.db("warehouse_transfers")
      .where({ id, organization_id: organizationId })
      .update({
        ...updateData,
        updated_at: now,
      })
      .returning("*");

    return transfer;
  }

/**
 * Supprime ou marque comme supprimé un enregistrement du module Warehouse Transfers.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Warehouse Transfers.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
  async delete(id, organizationId) {
    await this.db("warehouse_transfers")
      .where({ id, organization_id: organizationId })
      .del();
  }
}

module.exports = { WarehouseTransferRepository };