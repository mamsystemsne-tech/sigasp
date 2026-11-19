/**
 * Repository - Internal Transfers
 * Transferts internes entre emplacements au sein d'un même dépôt
 */

class InternalTransferRepository {
  constructor(db) {
    this.db = db;
  }

  /**
   * Lister tous les transferts internes
   */
/**
 * Recherche un enregistrement du module Internal Transfers par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Internal Transfers par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
  async findAll(filters = {}) {
    let query = this.db('internal_transfers');

    if (filters.warehouse_id) {
      query = query.where({ warehouse_id: filters.warehouse_id });
    }
    if (filters.status) {
      query = query.where({ status: filters.status });
    }

    return query.select('*').orderBy('created_at', 'desc');
  }

  /**
   * Récupérer un transfert par ID avec ses articles
   */
/**
 * Recherche un enregistrement du module Internal Transfers par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Internal Transfers par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
  async findById(id) {
    const transfer = await this.db('internal_transfers')
      .where({ id })
      .first();

    if (!transfer) return null;

    const items = await this.db('internal_transfer_items')
      .where({ transfer_id: id })
      .join('products', 'internal_transfer_items.product_id', 'products.id')
      .select(
        'internal_transfer_items.*',
        'products.name as product_name',
        'products.code as product_code'
      );

    return {
      ...transfer,
      items,
    };
  }

  /**
   * Créer un transfert interne
   */
  async insert(data) {
    const { warehouse_id, from_location_id, to_location_id, reason, status = 'pending' } = data;

    const [id] = await this.db('internal_transfers').insert({
      warehouse_id,
      from_location_id,
      to_location_id,
      reason,
      status,
      created_at: new Date(),
      updated_at: new Date(),
    });

    return this.findById(id);
  }

  /**
   * Ajouter un article au transfert
   */
  async addItem(transferId, item) {
    const { product_id, qty_to_transfer } = item;

    const [id] = await this.db('internal_transfer_items').insert({
      transfer_id: transferId,
      product_id,
      qty_to_transfer,
      created_at: new Date(),
    });

    return this.db('internal_transfer_items')
      .where({ id })
      .first();
  }

  /**
   * Mettre à jour le statut d'un transfert
   */
/**
 * Met à jour un enregistrement existant du module Internal Transfers.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Internal Transfers.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
  async updateStatus(id, status) {
    await this.db('internal_transfers')
      .where({ id })
      .update({
        status,
        updated_at: new Date(),
      });

    return this.findById(id);
  }

  /**
   * Valider un transfert (exécution)
   */
  async executeTransfer(id) {
    const transfer = await this.findById(id);
    if (!transfer) return null;

    // Vérifier le stock à l'emplacement source
    for (const item of transfer.items) {
      const sourceStock = await this.db('stock_by_location')
        .where({
          product_id: item.product_id,
          warehouse_id: transfer.warehouse_id,
          location_id: transfer.from_location_id,
        })
        .first();

      if (!sourceStock || sourceStock.qty < item.qty_to_transfer) {
        throw new Error(`Insufficient stock for product ${item.product_id} at source location`);
      }
    }

    // Effectuer les mouvements
    for (const item of transfer.items) {
      // Décrémenter source
      await this.db('stock_by_location')
        .where({
          product_id: item.product_id,
          warehouse_id: transfer.warehouse_id,
          location_id: transfer.from_location_id,
        })
        .update({
          qty: this.db.raw('qty - ?', [item.qty_to_transfer]),
          updated_at: new Date(),
        });

      // Incrémenter destination
      const destStock = await this.db('stock_by_location')
        .where({
          product_id: item.product_id,
          warehouse_id: transfer.warehouse_id,
          location_id: transfer.to_location_id,
        })
        .first();

      if (destStock) {
        await this.db('stock_by_location')
          .where({
            product_id: item.product_id,
            warehouse_id: transfer.warehouse_id,
            location_id: transfer.to_location_id,
          })
          .update({
            qty: this.db.raw('qty + ?', [item.qty_to_transfer]),
            updated_at: new Date(),
          });
      } else {
        await this.db('stock_by_location').insert({
          product_id: item.product_id,
          warehouse_id: transfer.warehouse_id,
          location_id: transfer.to_location_id,
          qty: item.qty_to_transfer,
          created_at: new Date(),
          updated_at: new Date(),
        });
      }
    }

    return this.updateStatus(id, 'completed');
  }
}

module.exports = InternalTransferRepository;
