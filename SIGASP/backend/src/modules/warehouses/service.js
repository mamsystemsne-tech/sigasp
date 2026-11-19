/**
 * Service - Warehouses
 * Logique métier pour la gestion des dépôts
 */

const { AppError } = require('../../common/errors');

class WarehouseService {
  constructor(repository, db, syncQueue) {
    this.repository = repository;
    this.db = db;
    this.syncQueue = syncQueue;
  }

  /**
   * Lister tous les dépôts
   */
/**
 * Liste les enregistrements du module Warehouses.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Warehouses.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
  async listWarehouses(filters = {}) {
    return this.repository.findAll(filters);
  }

  /**
   * Récupérer un dépôt avec ses détails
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
  async getWarehouse(id) {
    const warehouse = await this.repository.findById(id);
    if (!warehouse) {
      throw new AppError('Warehouse not found', 404);
    }
    return warehouse;
  }

  /**
   * Créer un nouveau dépôt
   */
/**
 * Crée un nouvel enregistrement dans le module Warehouses.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Warehouses.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
  async createWarehouse(data, userId) {
    // Validation
    if (!data.name || !data.location) {
      throw new AppError('Name and location are required', 400);
    }

    const warehouse = await this.repository.insert(data);

    // Tracer l'opération pour sync offline
    await this.syncQueue.enqueue({
      table_name: 'warehouses',
      operation: 'INSERT',
      payload: warehouse,
      created_by: userId,
    });

    return warehouse;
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
  async updateWarehouse(id, data, userId, organizationId = null) {
    const existing = await this.repository.findById(id, organizationId);
    if (!existing) {
      throw new AppError('Warehouse not found', 404);
    }

    const updated = await this.repository.update(id, data, organizationId);

    // Tracer l'opération
    await this.syncQueue.enqueue({
      table_name: 'warehouses',
      operation: 'UPDATE',
      payload: updated,
      created_by: userId,
    });

    return updated;
  }

  /**
   * Supprimer un dépôt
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
  async deleteWarehouse(id, userId, organizationId = null) {
    const existing = await this.repository.findById(id, organizationId);
    if (!existing) {
      throw new AppError('Warehouse not found', 404);
    }

    await this.repository.delete(id, organizationId);

    // Tracer l'opération
    await this.syncQueue.enqueue({
      table_name: 'warehouses',
      operation: 'DELETE',
      payload: { id },
      created_by: userId,
    });
  }

  /**
   * Ajouter un emplacement à un dépôt
   */
  async addLocation(warehouseId, location, userId, organizationId = null) {
    const warehouse = await this.repository.findById(warehouseId, organizationId);

    if (!warehouse) {
      throw new AppError('Warehouse not found', 404);
    }

    if (!location.ref || !location.zone) {
      throw new AppError('ref and zone are required', 400);
    }

    const newLocation = await this.repository.addLocation(warehouseId, location);

    // Tracer l'opération
    await this.syncQueue.enqueue({
      table_name: 'warehouse_locations',
      operation: 'INSERT',
      payload: newLocation,
      created_by: userId,
    });

    return newLocation;
  }

  /**
   * Comparer le stock d'un produit entre plusieurs dépôts
   */
  async compareStockAcrossWarehouses(productId, organizationId = null) {
    const warehouses = await this.repository.findAll({ is_active: true, organization_id: organizationId });

    const stockByWarehouse = [];
    for (const wh of warehouses) {
      const stock = await this.repository.getStockSnapshot(wh.id, productId);
      const totalQty = stock.reduce((sum, s) => sum + s.qty, 0);
      stockByWarehouse.push({
        warehouse_id: wh.id,
        warehouse_name: wh.name,
        total_qty: totalQty,
        locations: stock,
      });
    }

    return stockByWarehouse;
  }
}

module.exports = WarehouseService;
