'use strict';

const { Inject, Injectable } = require('@nestjs/common');
const { KNEX } = require('../../database/database.constants');

class TransfersRepository {
  constructor(db) {
    this.db = db;
  }

  findByIdempotencyKey(tenantId, idempotencyKey, trx) {
    return trx('stock_transfers')
      .where({ tenant_id: tenantId, idempotency_key: idempotencyKey })
      .first();
  }

  findTransfer(tenantId, transferId, trx, lock = false) {
    const query = trx('stock_transfers')
      .where({ tenant_id: tenantId, id: transferId });
    if (lock) query.forUpdate();
    return query.first();
  }

  findLines(tenantId, transferId, trx) {
    return trx('stock_transfer_lines')
      .leftJoin('product_lots', function joinTenantLot() {
        this.on('product_lots.id', '=', 'stock_transfer_lines.lot_id')
          .andOn('product_lots.tenant_id', '=', 'stock_transfer_lines.tenant_id')
          .andOn('product_lots.product_id', '=', 'stock_transfer_lines.product_id');
      })
      .select(
        'stock_transfer_lines.id',
        'stock_transfer_lines.product_id as productId',
        'stock_transfer_lines.lot_id as lotId',
        'product_lots.lot_number as lotNumber',
        'quantity',
        'stock_transfer_lines.created_at as createdAt',
      )
      .where({
        'stock_transfer_lines.tenant_id': tenantId,
        'stock_transfer_lines.transfer_id': transferId,
      })
      .orderBy('stock_transfer_lines.product_id')
      .orderBy('stock_transfer_lines.lot_id')
      .orderBy('stock_transfer_lines.id');
  }

  async getTransfer(tenantId, transferId, trx) {
    const transfer = await this.findTransfer(tenantId, transferId, trx);
    if (!transfer) return null;
    const workflowInstances = await trx('workflow_instances')
      .select('id', 'definition_id as definitionId', 'state')
      .where({
        tenant_id: tenantId,
        subject_type: 'STOCK_TRANSFER',
        subject_id: transferId,
      })
      .orderBy('id');

    return {
      id: transfer.id,
      warehouseId: transfer.warehouse_id,
      destinationWarehouseId: transfer.destination_warehouse_id,
      sourceLocationId: transfer.source_location_id,
      destinationLocationId: transfer.destination_location_id,
      status: transfer.status,
      idempotencyKey: transfer.idempotency_key,
      reason: transfer.reason,
      createdBy: transfer.created_by,
      createdAt: transfer.created_at,
      updatedAt: transfer.updated_at,
      executedAt: transfer.executed_at,
      cancelledAt: transfer.cancelled_at,
      workflowInstances,
      lines: await this.findLines(tenantId, transferId, trx),
    };
  }

  async createTransfer(payload, trx) {
    const [transfer] = await trx('stock_transfers')
      .insert({
        tenant_id: payload.tenantId,
        warehouse_id: payload.warehouseId,
        destination_warehouse_id: payload.destinationWarehouseId,
        source_location_id: payload.sourceLocationId,
        destination_location_id: payload.destinationLocationId,
        status: 'pending',
        idempotency_key: payload.idempotencyKey,
        reason: payload.reason,
        created_by: payload.createdBy,
      })
      .onConflict(['tenant_id', 'idempotency_key'])
      .ignore()
      .returning(['id']);

    if (!transfer) return null;

    await trx('stock_transfer_lines').insert(payload.lines.map((line) => ({
      tenant_id: payload.tenantId,
      transfer_id: transfer.id,
      product_id: line.productId,
      lot_id: line.lotId || null,
      quantity: line.quantity,
    })));

    return this.getTransfer(payload.tenantId, transfer.id, trx);
  }

  lockLocations(tenantId, locationIds, trx) {
    return trx('warehouse_locations')
      .select('id', 'warehouse_id', 'is_active', 'is_virtual')
      .where({ tenant_id: tenantId })
      .whereIn('id', locationIds)
      .orderBy('id')
      .forUpdate();
  }

  lockProducts(tenantId, productIds, trx) {
    return trx('products')
      .select(
        'id',
        'is_active',
        'lot_tracking_enabled',
        'expiry_tracking_enabled',
      )
      .where({ tenant_id: tenantId })
      .whereIn('id', productIds)
      .whereNull('deleted_at')
      .orderBy('id')
      .forUpdate();
  }

  async listTransfers(tenantId, filters, trx) {
    const conditions = (query) => {
      query.where('tenant_id', tenantId);
      if (filters.status) query.andWhere('status', filters.status);
      return query;
    };
    const countQuery = conditions(trx('stock_transfers')).count({ total: 'id' }).first();
    const itemsQuery = conditions(trx('stock_transfers'))
      .select(
        'id',
        'warehouse_id as warehouseId',
        'destination_warehouse_id as destinationWarehouseId',
        'source_location_id as sourceLocationId',
        'destination_location_id as destinationLocationId',
        'status',
        'reason',
        'created_by as createdBy',
        'created_at as createdAt',
        'updated_at as updatedAt',
        'executed_at as executedAt',
        'cancelled_at as cancelledAt',
      )
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .limit(filters.pageSize)
      .offset((filters.page - 1) * filters.pageSize);
    const [countRow, items] = await Promise.all([countQuery, itemsQuery]);
    return { items, totalItems: Number(countRow.total) };
  }

  updateStatus(tenantId, transferId, status, trx) {
    const timestamp = trx.fn.now();
    return trx('stock_transfers')
      .where({ tenant_id: tenantId, id: transferId, status: 'pending' })
      .update({
        status,
        updated_at: timestamp,
        ...(status === 'completed' ? { executed_at: timestamp } : {}),
        ...(status === 'cancelled' ? { cancelled_at: timestamp } : {}),
      })
      .returning(['id']);
  }

  recordAudit(payload, trx) {
    return trx('audit_logs').insert({
      tenant_id: payload.tenantId,
      actor_user_id: payload.actorUserId,
      action: payload.action,
      entity_type: 'stock_transfer',
      entity_id: payload.entityId,
      metadata: JSON.stringify(payload.metadata),
    });
  }
}

Inject(KNEX)(TransfersRepository, undefined, 0);
Injectable()(TransfersRepository);

module.exports = { TransfersRepository };
