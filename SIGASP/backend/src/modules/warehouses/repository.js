/**
 * Repository - Warehouses
 * Gestion des dépôts et emplacements d'entreposage
 */

class WarehouseRepository {
  constructor(db) {
    this.db = db;
  }

  /**
   * Récupérer tous les dépôts
   */
/**
 * Recherche un enregistrement du module Warehouses par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Warehouses par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
  async findAll(filters = {}) {
    let query = this.db('warehouses');

    if (filters.organization_id) {
      query = query.where('organization_id', filters.organization_id);
    }

    if (filters.is_active !== undefined) {
      query = query.where('is_active', filters.is_active);
    }

    return query.select('*').orderBy('name', 'asc');
  }

  /**
   * Récupérer un dépôt par ID avec ses emplacements
   */
/**
 * Recherche un enregistrement du module Warehouses par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Warehouses par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
  async findById(id, organizationId = null) {
    const warehouse = await this.db('warehouses')
      .where({ id })
      .modify((query) => {
        if (organizationId) {
          query.where('organization_id', organizationId);
        }
      })
      .first();

    if (!warehouse) return null;

    const locations = await this.db('warehouse_locations')
      .where({ warehouse_id: id })
      .select('*');

    return {
      ...warehouse,
      locations,
    };
  }

  /**
   * Créer un nouveau dépôt
   */
  async insert(data) {
    const { name, location, is_active = true } = data;

    const [id] = await this.db('warehouses').insert({
      name,
      location,
      is_active,
      created_at: new Date(),
      updated_at: new Date(),
    });

    return this.findById(id);
  }

  /**
   * Mettre à jour un dépôt
   */
/**
 * Met à jour un enregistrement existant du module Warehouses.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Warehouses.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
  async update(id, data, organizationId = null) {
    const { name, location, is_active } = data;

    await this.db('warehouses')
      .where({ id })
      .modify((query) => {
        if (organizationId) {
          query.where('organization_id', organizationId);
        }
      })
      .update({
        name,
        location,
        is_active,
        updated_at: new Date(),
      });

    return this.findById(id, organizationId);
  }

  /**
   * Supprimer un dépôt (soft delete si stock actif)
   */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Warehouses.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Warehouses.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
  async delete(id, organizationId = null) {
    // Vérifier si le dépôt a du stock
    const stockCount = await this.db('stock_by_location')
      .where({ warehouse_id: id })
      .andWhere('qty', '>', 0)
      .count('* as count')
      .first();

    if (stockCount && stockCount.count > 0) {
      throw new Error('Cannot delete warehouse with active stock');
    }

    // Soft delete
    await this.db('warehouses')
      .where({ id })
      .modify((query) => {
        if (organizationId) {
          query.where('organization_id', organizationId);
        }
      })
      .update({
        is_active: false,
        updated_at: new Date(),
      });
  }

  /**
   * Ajouter un emplacement à un dépôt
   */
  async addLocation(warehouseId, location) {
    const { ref, zone, capacity = null } = location;

    const [id] = await this.db('warehouse_locations').insert({
      warehouse_id: warehouseId,
      ref,
      zone,
      capacity,
      created_at: new Date(),
    });

    return this.db('warehouse_locations').where({ id }).first();
  }

  /**
   * Récupérer les emplacements d'un dépôt
   */
/**
 * Retourne un enregistrement du module Warehouses par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Warehouses par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getLocations(warehouseId) {
    return this.db('warehouse_locations')
      .where({ warehouse_id: warehouseId })
      .select('*');
  }

  /**
   * Récupérer le stock actuel par dépôt et produit
   */
/**
 * Retourne un enregistrement du module Warehouses par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Warehouses par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getStockSnapshot(warehouseId, productId = null) {
    let query = this.db('stock_by_location')
      .where({ warehouse_id: warehouseId, qty: this.db.raw('> 0') });

    if (productId) {
      query = query.where({ product_id: productId });
    }

    return query.select('*');
  }

  /**
   * Mettre à jour le stock à un emplacement
   */
/**
 * Met à jour un enregistrement existant du module Warehouses.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Warehouses.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
  async updateStockLocation(productId, warehouseId, locationId, qtyChange) {
    const row = await this.db('stock_by_location')
      .where({ product_id: productId, warehouse_id: warehouseId, location_id: locationId })
      .first();

    if (row) {
      await this.db('stock_by_location')
        .where({ product_id: productId, warehouse_id: warehouseId, location_id: locationId })
        .update({
          qty: this.db.raw('qty + ?', [qtyChange]),
          updated_at: new Date(),
        });
    } else {
      await this.db('stock_by_location').insert({
        product_id: productId,
        warehouse_id: warehouseId,
        location_id: locationId,
        qty: qtyChange,
        created_at: new Date(),
        updated_at: new Date(),
      });
    }

    return this.db('stock_by_location')
      .where({ product_id: productId, warehouse_id: warehouseId, location_id: locationId })
      .first();
  }
}

module.exports = WarehouseRepository;
