/**
 * Service - Internal Transfers
 * Logique métier pour les transferts internes
 */

const { AppError } = require('../../common/errors');

class InternalTransferService {
  constructor(repository, db, syncQueue) {
    this.repository = repository;
    this.db = db;
    this.syncQueue = syncQueue;
  }

  /**
   * Lister tous les transferts (avec filtres optionnels)
   */
/**
 * Liste les enregistrements du module Internal Transfers.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Internal Transfers.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
  async listTransfers(filters = {}) {
    return this.repository.findAll(filters);
  }

  /**
   * Récupérer un transfert
   */
/**
 * Retourne un enregistrement du module Internal Transfers par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Internal Transfers par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
  async getTransfer(id) {
    const transfer = await this.repository.findById(id);
    if (!transfer) {
      throw new AppError('Transfer not found', 404);
    }
    return transfer;
  }

  /**
   * Créer un nouveau transfert interne
   */
/**
 * Crée un nouvel enregistrement dans le module Internal Transfers.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Internal Transfers.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
  async createTransfer(data, userId) {
    const { warehouse_id, from_location_id, to_location_id, reason, items } = data;

    if (!warehouse_id || !from_location_id || !to_location_id) {
      throw new AppError('warehouse_id, from_location_id, and to_location_id are required', 400);
    }

    if (!items || items.length === 0) {
      throw new AppError('At least one item is required', 400);
    }

    if (from_location_id === to_location_id) {
      throw new AppError('Source and destination locations must be different', 400);
    }

    // Créer le transfert
    const transfer = await this.repository.insert({
      warehouse_id,
      from_location_id,
      to_location_id,
      reason: reason || 'Internal stock transfer',
      status: 'pending',
    });

    // Ajouter les articles
    for (const item of items) {
      if (!item.product_id || !item.qty_to_transfer || item.qty_to_transfer <= 0) {
        throw new AppError('Each item must have product_id and qty_to_transfer > 0', 400);
      }

      await this.repository.addItem(transfer.id, item);
    }

    // Recharger pour obtenir les articles
    const fullTransfer = await this.repository.findById(transfer.id);

    // Tracer l'opération
    await this.syncQueue.enqueue({
      table_name: 'internal_transfers',
      operation: 'INSERT',
      payload: fullTransfer,
      created_by: userId,
    });

    return fullTransfer;
  }

  /**
   * Valider et exécuter un transfert
   */
  async executeTransfer(id, userId) {
    const transfer = await this.getTransfer(id);

    if (transfer.status !== 'pending') {
      throw new AppError('Only pending transfers can be executed', 400);
    }

    // Exécuter le transfert (mouvements de stock)
    const executed = await this.repository.executeTransfer(id);

    // Tracer l'opération
    await this.syncQueue.enqueue({
      table_name: 'internal_transfers',
      operation: 'UPDATE',
      payload: executed,
      created_by: userId,
    });

    return executed;
  }

  /**
   * Annuler un transfert
   */
  async cancelTransfer(id, userId) {
    const transfer = await this.getTransfer(id);

    if (transfer.status !== 'pending') {
      throw new AppError('Only pending transfers can be cancelled', 400);
    }

    const cancelled = await this.repository.updateStatus(id, 'cancelled');

    // Tracer l'opération
    await this.syncQueue.enqueue({
      table_name: 'internal_transfers',
      operation: 'UPDATE',
      payload: cancelled,
      created_by: userId,
    });

    return cancelled;
  }
}

module.exports = InternalTransferService;
