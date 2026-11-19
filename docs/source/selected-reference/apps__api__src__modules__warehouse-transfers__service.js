const { WarehouseTransferRepository } = require('./repository');
const buildProductsRepository = require('../products/repository');
const WarehouseRepository = require('../warehouses/repository');
const { createError } = require('../../common/errors');

class WarehouseTransferService {
  constructor(db) {
    this.db = db;
    this.repository = new WarehouseTransferRepository(db);
    this.productsRepository = buildProductsRepository(db);
    this.warehousesRepository = new WarehouseRepository(db);
  }

  async createTransfer(data, organizationId, tenantId) {
    const items = (data.items || []).map((item) => ({
      product_id: item.product_id ?? item.productId,
      quantity: item.quantity,
    }));
    if (data.from_warehouse_id === data.to_warehouse_id) {
      throw createError(400, 'Source and destination warehouses must be different');
    }
    if (!items.length || items.some((item) =>
      !Number.isInteger(item.product_id) || !Number.isInteger(item.quantity) || item.quantity < 1)) {
      throw createError(400, 'At least one valid product line is required');
    }

    const [source, destination] = await Promise.all([
      this.warehousesRepository.findActiveByIdInTenant(data.from_warehouse_id, organizationId, tenantId, this.db),
      this.warehousesRepository.findActiveByIdInTenant(data.to_warehouse_id, organizationId, tenantId, this.db),
    ]);
    if (!source) throw createError(404, 'Source warehouse not found');
    if (!destination) throw createError(404, 'Destination warehouse not found');

    for (const item of items) {
      const product = await this.productsRepository.findByIdInTenant(item.product_id, organizationId, tenantId, this.db);
      if (!product) throw createError(404, `Product ${item.product_id} not found`);
    }

    return this.repository.create({
      from_warehouse_id: data.from_warehouse_id,
      to_warehouse_id: data.to_warehouse_id,
      reason: data.reason,
      items,
      organization_id: organizationId,
      tenant_id: tenantId,
    });
  }

  async getTransferById(id, organizationId, tenantId) {
    const transfer = await this.repository.findById(id, organizationId, tenantId);
    if (!transfer) throw createError(404, 'Warehouse transfer not found');
    return transfer;
  }

  listTransfers(organizationId, tenantId, filters = {}) {
    return this.repository.findByOrganization(organizationId, tenantId, filters);
  }

  async updateTransfer(id, updateData, organizationId, tenantId) {
    const transfer = await this.getTransferById(id, organizationId, tenantId);
    if (transfer.status !== 'pending') throw createError(409, 'Only pending transfers can be updated');
    if (Object.keys(updateData).some((key) => key !== 'reason')) {
      throw createError(400, 'Only the transfer reason can be updated');
    }
    const updated = await this.repository.update(id, updateData, organizationId, tenantId);
    if (!updated) throw createError(409, 'Transfer changed; reload before retrying');
    return updated;
  }

  async deleteTransfer(id, organizationId, tenantId) {
    const transfer = await this.getTransferById(id, organizationId, tenantId);
    if (transfer.status !== 'pending') throw createError(409, 'Only pending transfers can be cancelled');
    const changed = await this.repository.delete(id, organizationId, tenantId);
    if (changed !== 1) throw createError(409, 'Transfer changed; reload before retrying');
  }

  async approveTransfer(id, approvedBy, organizationId, tenantId) {
    await this.getTransferById(id, organizationId, tenantId);
    void approvedBy;
    throw createError(409, 'Warehouse transfer execution requires a ledger-backed dispatch and receipt workflow');
  }
}

module.exports = { WarehouseTransferService };
