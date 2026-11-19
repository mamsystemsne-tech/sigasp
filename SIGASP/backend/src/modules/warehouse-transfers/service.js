/**
 * Service layer for warehouse-transfers.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const { WarehouseTransferRepository } = require("./repository");
const { createError } = require("../../common/errors");

class WarehouseTransferService {
  constructor(db) {
    this.db = db;
    this.repository = new WarehouseTransferRepository(db);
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
  async createTransfer(transferData, organizationId) {
    try {
      // Validate that source and destination warehouses are different
      if (transferData.from_warehouse_id === transferData.to_warehouse_id) {
        throw createError(400, "Source and destination warehouses must be different");
      }

      // Check if warehouses exist and belong to the organization
      const [fromWarehouse] = await this.db("warehouses")
        .where({
          id: transferData.from_warehouse_id,
          organization_id: organizationId
        });

      const [toWarehouse] = await this.db("warehouses")
        .where({
          id: transferData.to_warehouse_id,
          organization_id: organizationId
        });

      if (!fromWarehouse) {
        throw createError(404, "Source warehouse not found");
      }

      if (!toWarehouse) {
        throw createError(404, "Destination warehouse not found");
      }

      // Check if product exists
      const [product] = await this.db("products")
        .where({ id: transferData.product_id });

      if (!product) {
        throw createError(404, "Product not found");
      }

      // Check stock availability in source warehouse
      const [stock] = await this.db("stock")
        .where({
          warehouse_id: transferData.from_warehouse_id,
          product_id: transferData.product_id
        });

      if (!stock || stock.quantity < transferData.quantity) {
        throw createError(400, "Insufficient stock in source warehouse");
      }

      return await this.repository.create({
        ...transferData,
        organization_id: organizationId
      });
    } catch (error) {
      if (error.code === "23505") { // Unique constraint violation
        throw createError(409, "Transfer already exists");
      }
      throw error;
    }
  }

/**
 * Retourne un enregistrement du module Warehouse Transfers par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Warehouse Transfers par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getTransferById(id, organizationId) {
    const transfer = await this.repository.findById(id, organizationId);

    if (!transfer) {
      throw createError(404, "Warehouse transfer not found");
    }

    return transfer;
  }

/**
 * Liste les enregistrements du module Warehouse Transfers.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Warehouse Transfers.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
  async listTransfers(organizationId, filters = {}) {
    return await this.repository.findByOrganization(organizationId, filters);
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
  async updateTransfer(id, updateData, organizationId) {
    // Check if transfer exists
    const transfer = await this.getTransferById(id, organizationId);

    // Prevent updates if transfer is completed or cancelled
    if (transfer.status === "completed" || transfer.status === "cancelled") {
      throw createError(400, "Cannot update completed or cancelled transfers");
    }

    // If changing warehouses, validate they exist and are different
    if (updateData.from_warehouse_id || updateData.to_warehouse_id) {
      const fromWarehouseId = updateData.from_warehouse_id || transfer.from_warehouse_id;
      const toWarehouseId = updateData.to_warehouse_id || transfer.to_warehouse_id;

      if (fromWarehouseId === toWarehouseId) {
        throw createError(400, "Source and destination warehouses must be different");
      }

      const [fromWarehouse] = await this.db("warehouses")
        .where({ id: fromWarehouseId, organization_id: organizationId });

      const [toWarehouse] = await this.db("warehouses")
        .where({ id: toWarehouseId, organization_id: organizationId });

      if (!fromWarehouse) {
        throw createError(404, "Source warehouse not found");
      }

      if (!toWarehouse) {
        throw createError(404, "Destination warehouse not found");
      }
    }

    // If changing quantity, check stock availability
    if (updateData.quantity) {
      const [stock] = await this.db("stock")
        .where({
          warehouse_id: transfer.from_warehouse_id,
          product_id: transfer.product_id
        });

      if (!stock || stock.quantity < updateData.quantity) {
        throw createError(400, "Insufficient stock in source warehouse");
      }
    }

    try {
      return await this.repository.update(id, updateData, organizationId);
    } catch (error) {
      if (error.code === "23505") {
        throw createError(409, "Transfer update conflicts with existing data");
      }
      throw error;
    }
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
  async deleteTransfer(id, organizationId) {
    // Check if transfer exists
    const transfer = await this.getTransferById(id, organizationId);

    // Prevent deletion if transfer is completed
    if (transfer.status === "completed") {
      throw createError(400, "Cannot delete completed transfers");
    }

    await this.repository.delete(id, organizationId);
  }

  async approveTransfer(id, approvedBy, organizationId) {
    const transfer = await this.getTransferById(id, organizationId);

    if (transfer.status !== "pending") {
      throw createError(400, "Only pending transfers can be approved");
    }

    // Update stock quantities
    await this.db.transaction(async (trx) => {
      // Decrease stock in source warehouse
      await trx("stock")
        .where({
          warehouse_id: transfer.from_warehouse_id,
          product_id: transfer.product_id
        })
        .decrement("quantity", transfer.quantity);

      // Increase stock in destination warehouse (or create if doesn't exist)
      const [existingStock] = await trx("stock")
        .where({
          warehouse_id: transfer.to_warehouse_id,
          product_id: transfer.product_id
        });

      if (existingStock) {
        await trx("stock")
          .where({
            warehouse_id: transfer.to_warehouse_id,
            product_id: transfer.product_id
          })
          .increment("quantity", transfer.quantity);
      } else {
        await trx("stock").insert({
          warehouse_id: transfer.to_warehouse_id,
          product_id: transfer.product_id,
          quantity: transfer.quantity,
          organization_id: organizationId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }
    });

    return await this.repository.update(id, {
      status: "completed",
      approved_by: approvedBy
    }, organizationId);
  }
}

module.exports = { WarehouseTransferService };
