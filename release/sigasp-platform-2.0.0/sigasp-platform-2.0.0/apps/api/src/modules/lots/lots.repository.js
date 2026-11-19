'use strict';

const { Inject, Injectable } = require('@nestjs/common');
const { KNEX } = require('../../database/database.constants');

class LotsRepository {
  constructor(db) {
    this.db = db;
  }

  lockProduct(tenantId, productId, trx) {
    return trx('products')
      .select('id', 'is_active', 'lot_tracking_enabled', 'expiry_tracking_enabled')
      .where({ tenant_id: tenantId, id: productId, deleted_at: null })
      .forUpdate()
      .first();
  }

  findByIdempotencyKey(tenantId, idempotencyKey, trx) {
    return trx('product_lots')
      .select(
        'id',
        'tenant_id',
        'product_id',
        'lot_number',
        trx.raw('manufactured_on::text as manufactured_on'),
        trx.raw('expires_on::text as expires_on'),
        'status',
        'idempotency_key',
        'recall_reason',
        'recalled_by',
        'recalled_at',
        'created_by',
        'created_at',
      )
      .where({ tenant_id: tenantId, idempotency_key: idempotencyKey })
      .first();
  }

  findByNumber(tenantId, productId, lotNumber, trx) {
    return trx('product_lots')
      .where({ tenant_id: tenantId, product_id: productId, lot_number: lotNumber })
      .first(['id']);
  }

  async createLot(payload, trx) {
    const [created] = await trx('product_lots')
      .insert({
        tenant_id: payload.tenantId,
        product_id: payload.productId,
        lot_number: payload.lotNumber,
        manufactured_on: payload.manufacturedOn || null,
        expires_on: payload.expiresOn || null,
        idempotency_key: payload.idempotencyKey,
        created_by: payload.createdBy,
      })
      .onConflict()
      .ignore()
      .returning(['id']);
    if (!created) return null;
    return this.findLot(payload.tenantId, created.id, trx);
  }

  findLot(tenantId, lotId, trx, lock = false) {
    const query = trx('product_lots')
      .select(
        'id',
        'tenant_id',
        'product_id',
        'lot_number',
        trx.raw('manufactured_on::text as manufactured_on'),
        trx.raw('expires_on::text as expires_on'),
        'status',
        'idempotency_key',
        'recall_reason',
        'recalled_by',
        'recalled_at',
        'created_by',
        'created_at',
      )
      .where({ tenant_id: tenantId, id: lotId });
    if (lock) query.forUpdate();
    return query.first();
  }

  async recallLot(tenantId, lotId, actorUserId, reason, trx) {
    const [updated] = await trx('product_lots')
      .where({ tenant_id: tenantId, id: lotId, status: 'active' })
      .update({
        status: 'recalled',
        recall_reason: reason,
        recalled_by: actorUserId,
        recalled_at: trx.fn.now(),
      })
      .returning(['id']);
    if (!updated) return null;
    return this.findLot(tenantId, updated.id, trx);
  }

  async listLots(tenantId, filters, trx) {
    const conditions = (query) => {
      query.where('product_lots.tenant_id', tenantId);
      if (filters.productId) query.andWhere('product_lots.product_id', filters.productId);
      if (filters.status) query.andWhere('product_lots.status', filters.status);
      if (filters.expiresBefore) {
        query.andWhere('product_lots.expires_on', '<=', filters.expiresBefore);
      }
      return query;
    };

    const balances = trx('stock_entries')
      .select('tenant_id', 'product_id', 'lot_id')
      .sum({
        balance: trx.raw('CASE WHEN ?? = ? THEN ?? ELSE -?? END', [
          'operation',
          'IN',
          'quantity',
          'quantity',
        ]),
      })
      .where({ tenant_id: tenantId })
      .whereNotNull('lot_id')
      .groupBy('tenant_id', 'product_id', 'lot_id')
      .as('lot_balances');
    const countQuery = conditions(trx('product_lots'))
      .count({ total: 'product_lots.id' })
      .first();
    const itemsQuery = conditions(trx('product_lots'))
      .join('products', function joinTenantProduct() {
        this.on('products.id', '=', 'product_lots.product_id')
          .andOn('products.tenant_id', '=', 'product_lots.tenant_id');
      })
      .leftJoin(balances, function joinLotBalance() {
        this.on('lot_balances.tenant_id', '=', 'product_lots.tenant_id')
          .andOn('lot_balances.product_id', '=', 'product_lots.product_id')
          .andOn('lot_balances.lot_id', '=', 'product_lots.id');
      })
      .select(
        'product_lots.id',
        'product_lots.product_id as productId',
        'products.sku as productSku',
        'products.name as productName',
        'product_lots.lot_number as lotNumber',
        trx.raw('product_lots.manufactured_on::text as ??', ['manufacturedOn']),
        trx.raw('product_lots.expires_on::text as ??', ['expiresOn']),
        'product_lots.status',
        'product_lots.recall_reason as recallReason',
        'product_lots.recalled_by as recalledBy',
        'product_lots.recalled_at as recalledAt',
        'product_lots.created_by as createdBy',
        'product_lots.created_at as createdAt',
        trx.raw('COALESCE(??, 0)::numeric as ??', ['lot_balances.balance', 'onHand']),
      )
      .orderByRaw('product_lots.expires_on ASC NULLS LAST')
      .orderBy('product_lots.lot_number')
      .orderBy('product_lots.id')
      .limit(filters.pageSize)
      .offset((filters.page - 1) * filters.pageSize);

    const [countRow, items] = await Promise.all([countQuery, itemsQuery]);
    return {
      items: items.map((item) => ({ ...item, onHand: Number(item.onHand) })),
      totalItems: Number(countRow.total),
    };
  }

  findLocation(tenantId, locationId, trx) {
    return trx('warehouse_locations')
      .select('id', 'is_virtual')
      .where({ tenant_id: tenantId, id: locationId })
      .first();
  }

  async getBalance(tenantId, lot, trx, location = null) {
    const query = trx('stock_entries')
      .where({
        tenant_id: tenantId,
        product_id: lot.product_id,
        lot_id: lot.id,
      });
    if (location) {
      query.andWhere((locationQuery) => {
        locationQuery.where('location_id', location.id);
        if (location.is_virtual) locationQuery.orWhereNull('location_id');
      });
    }
    const row = await query.sum({
      balance: trx.raw('CASE WHEN ?? = ? THEN ?? ELSE -?? END', [
        'operation',
        'IN',
        'quantity',
        'quantity',
      ]),
    }).first();
    return Number(row.balance || 0);
  }

  recordAudit(payload, trx) {
    return trx('audit_logs').insert({
      tenant_id: payload.tenantId,
      actor_user_id: payload.actorUserId,
      action: payload.action,
      entity_type: 'product_lot',
      entity_id: payload.entityId,
      metadata: JSON.stringify(payload.metadata),
    });
  }
}

Inject(KNEX)(LotsRepository, undefined, 0);
Injectable()(LotsRepository);

module.exports = { LotsRepository };
