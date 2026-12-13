const { Inject, Injectable } = require('@nestjs/common');
const { KNEX } = require('../../database/database.constants');

class StockRepository {
  constructor(db) {
    this.db = db;
  }

  async createProduct(payload, trx) {
    const [product] = await trx('products')
      .insert({
        tenant_id: payload.tenantId,
        sku: payload.sku,
        name: payload.name,
        description: payload.description,
        unit: payload.unit,
        lot_tracking_enabled: payload.lotTrackingEnabled,
        expiry_tracking_enabled: payload.expiryTrackingEnabled,
        created_by: payload.createdBy,
      })
      .onConflict(['tenant_id', 'sku'])
      .ignore()
      .returning([
        'id',
        'tenant_id',
        'sku',
        'name',
        'description',
        'unit',
        'lot_tracking_enabled',
        'expiry_tracking_enabled',
        'created_at',
        'updated_at',
        'version',
      ]);

    return product || null;
  }

  async createWarehouse(payload, trx) {
    const [warehouse] = await trx('warehouses')
      .insert({
        tenant_id: payload.tenantId,
        code: payload.code,
        name: payload.name,
      })
      .onConflict(['tenant_id', 'code'])
      .ignore()
      .returning(['id', 'tenant_id', 'code', 'name', 'is_active', 'created_at', 'updated_at', 'version']);

    return warehouse || null;
  }

  getWarehousePublic(tenantId, warehouseId, trx) {
    return trx('warehouses').select(
      'id', 'code', 'name', 'is_active', 'created_at', 'updated_at', 'version',
    ).where({ tenant_id: tenantId, id: warehouseId }).first();
  }

  async listWarehouses(tenantId, filters, trx) {
    const conditions = (query) => {
      query.where('tenant_id', tenantId);
      if (filters.isActive !== undefined) query.andWhere('is_active', filters.isActive);
      return query;
    };
    const countQuery = conditions(trx('warehouses')).count({ total: 'id' }).first();
    const itemsQuery = conditions(trx('warehouses'))
      .select('id', 'code', 'name', 'is_active', 'created_at', 'updated_at', 'version')
      .orderBy('code')
      .orderBy('id')
      .limit(filters.pageSize)
      .offset((filters.page - 1) * filters.pageSize);
    const [countRow, items] = await Promise.all([countQuery, itemsQuery]);
    return { items, totalItems: Number(countRow.total) };
  }

  lockWarehouse(tenantId, warehouseId, trx) {
    return trx('warehouses')
      .where({ tenant_id: tenantId, id: warehouseId })
      .forUpdate()
      .first(['id', 'is_active', 'version']);
  }

  async updateWarehouse(tenantId, warehouseId, expectedVersion, changes, trx) {
    const update = { version: trx.raw('?? + 1', ['version']), updated_at: trx.fn.now() };
    if (Object.hasOwn(changes, 'name')) update.name = changes.name;
    if (Object.hasOwn(changes, 'isActive')) update.is_active = changes.isActive;
    const [row] = await trx('warehouses')
      .where({ tenant_id: tenantId, id: warehouseId, version: expectedVersion })
      .update(update).returning(['id']);
    if (!row) return null;
    return trx('warehouses').select(
      'id', 'code', 'name', 'is_active', 'created_at', 'updated_at', 'version',
    ).where({ tenant_id: tenantId, id: warehouseId }).first();
  }

  hasActiveLocations(tenantId, warehouseId, trx) {
    return trx('warehouse_locations').select('id')
      .where({ tenant_id: tenantId, warehouse_id: warehouseId, is_active: true }).first();
  }

  async createLocation(payload, trx) {
    const [location] = await trx('warehouse_locations')
      .insert({
        tenant_id: payload.tenantId,
        warehouse_id: payload.warehouseId,
        code: payload.code,
        name: payload.name,
      })
      .onConflict(['tenant_id', 'warehouse_id', 'code'])
      .ignore()
      .returning([
        'id',
        'tenant_id',
        'warehouse_id',
        'code',
        'name',
        'is_active',
        'is_virtual',
        'created_at',
        'updated_at',
        'version',
      ]);

    return location || null;
  }

  async listLocations(tenantId, filters, trx) {
    const conditions = (query) => {
      query.where('warehouse_locations.tenant_id', tenantId);
      if (filters.warehouseId) {
        query.andWhere('warehouse_locations.warehouse_id', filters.warehouseId);
      }
      if (filters.isActive !== undefined) {
        query.andWhere('warehouse_locations.is_active', filters.isActive);
      }
      return query;
    };
    const countQuery = conditions(trx('warehouse_locations')).count({
      total: 'warehouse_locations.id',
    }).first();
    const itemsQuery = conditions(trx('warehouse_locations'))
      .join('warehouses', function joinTenantWarehouse() {
        this.on('warehouses.id', '=', 'warehouse_locations.warehouse_id')
          .andOn('warehouses.tenant_id', '=', 'warehouse_locations.tenant_id');
      })
      .select(
        'warehouse_locations.id',
        'warehouse_locations.warehouse_id',
        'warehouses.code as warehouse_code',
        'warehouse_locations.code',
        'warehouse_locations.name',
        'warehouse_locations.is_active',
        'warehouse_locations.is_virtual',
        'warehouse_locations.created_at',
        'warehouse_locations.updated_at',
        'warehouse_locations.version',
      )
      .orderBy('warehouses.code')
      .orderBy('warehouse_locations.code')
      .orderBy('warehouse_locations.id')
      .limit(filters.pageSize)
      .offset((filters.page - 1) * filters.pageSize);
    const [countRow, items] = await Promise.all([countQuery, itemsQuery]);
    return { items, totalItems: Number(countRow.total) };
  }

  lockLocation(tenantId, locationId, trx) {
    return trx('warehouse_locations')
      .where({ tenant_id: tenantId, id: locationId })
      .forUpdate()
      .first(['id', 'warehouse_id', 'is_active', 'is_virtual', 'version']);
  }

  async updateLocation(tenantId, locationId, expectedVersion, changes, trx) {
    const update = { version: trx.raw('?? + 1', ['version']), updated_at: trx.fn.now() };
    if (Object.hasOwn(changes, 'name')) update.name = changes.name;
    if (Object.hasOwn(changes, 'isActive')) update.is_active = changes.isActive;
    const [row] = await trx('warehouse_locations')
      .where({ tenant_id: tenantId, id: locationId, version: expectedVersion })
      .update(update).returning(['id']);
    if (!row) return null;
    return trx('warehouse_locations').select(
      'id', 'warehouse_id', 'code', 'name', 'is_active', 'is_virtual',
      'created_at', 'updated_at', 'version',
    ).where({ tenant_id: tenantId, id: locationId }).first();
  }

  async hasPositiveStockAtLocation(tenantId, location, trx) {
    const query = trx('stock_entries').select('product_id')
      .where({ tenant_id: tenantId });
    query.andWhere((locationQuery) => {
      locationQuery.where('location_id', location.id);
      if (location.is_virtual) locationQuery.orWhereNull('location_id');
    });
    return query.groupBy('product_id', 'lot_id')
      .havingRaw('SUM(CASE WHEN ?? = ? THEN ?? ELSE -?? END) > 0', [
        'operation', 'IN', 'quantity', 'quantity',
      ]).first();
  }

  getLocationPublic(tenantId, locationId, trx) {
    return trx('warehouse_locations').select(
      'id', 'warehouse_id', 'code', 'name', 'is_active', 'is_virtual',
      'created_at', 'updated_at', 'version',
    ).where({ tenant_id: tenantId, id: locationId }).first();
  }

  findLocation(tenantId, locationId, trx) {
    return trx('warehouse_locations')
      .where({ tenant_id: tenantId, id: locationId })
      .first(['id', 'warehouse_id', 'is_active', 'is_virtual']);
  }

  async ensureUnallocatedLocation(tenantId, trx) {
    const [insertedWarehouse] = await trx('warehouses')
      .insert({
        tenant_id: tenantId,
        code: 'LEGACY',
        name: 'Stock historique non localisé',
      })
      .onConflict(['tenant_id', 'code'])
      .ignore()
      .returning(['id']);
    const warehouse = insertedWarehouse || await trx('warehouses')
      .where({ tenant_id: tenantId, code: 'LEGACY' })
      .first(['id']);

    await trx('warehouse_locations')
      .insert({
        tenant_id: tenantId,
        warehouse_id: warehouse.id,
        code: 'UNALLOCATED',
        name: 'Emplacement historique non localisé',
        is_virtual: true,
      })
      .onConflict(['tenant_id', 'warehouse_id', 'code'])
      .ignore();

    return trx('warehouse_locations')
      .where({
        tenant_id: tenantId,
        warehouse_id: warehouse.id,
        code: 'UNALLOCATED',
      })
      .first(['id', 'warehouse_id', 'is_active', 'is_virtual']);
  }

  recordAudit(payload, trx) {
    return trx('audit_logs').insert({
      tenant_id: payload.tenantId,
      actor_user_id: payload.actorUserId,
      action: payload.action,
      entity_type: payload.entityType,
      entity_id: payload.entityId,
      metadata: JSON.stringify(payload.metadata),
    });
  }

  async listProducts(tenantId, filters, trx) {
    const conditions = (query) => {
      query.where('tenant_id', tenantId).whereNull('deleted_at');
      if (filters.isActive !== undefined) query.andWhere('is_active', filters.isActive);
      if (filters.search) {
        query.andWhere((searchQuery) => searchQuery
          .whereILike('sku', `%${filters.search}%`)
          .orWhereILike('name', `%${filters.search}%`));
      }
      return query;
    };

    const countQuery = conditions(trx('products')).count({ total: 'id' }).first();
    const offset = (filters.page - 1) * filters.pageSize;
    const itemsQuery = conditions(trx('products'))
      .select(
        'id',
        'sku',
        'name',
        'description',
        'unit',
        'is_active as isActive',
        'lot_tracking_enabled as lotTrackingEnabled',
        'expiry_tracking_enabled as expiryTrackingEnabled',
        'created_at as createdAt',
        'updated_at as updatedAt',
        'version',
      )
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .limit(filters.pageSize)
      .offset(offset);

    const [countRow, items] = await Promise.all([countQuery, itemsQuery]);
    return { items, totalItems: Number(countRow.total) };
  }

  async listEntries(tenantId, filters, trx, location = null) {
    const conditions = (query) => {
      query.where('stock_entries.tenant_id', tenantId);
      if (filters.productId) query.andWhere('stock_entries.product_id', filters.productId);
      if (filters.locationId) {
        query.andWhere((locationQuery) => {
          locationQuery.where('stock_entries.location_id', filters.locationId);
          if (location.is_virtual) locationQuery.orWhereNull('stock_entries.location_id');
        });
      }
      if (filters.lotId) query.andWhere('stock_entries.lot_id', filters.lotId);
      if (filters.operation) query.andWhere('stock_entries.operation', filters.operation);
      if (filters.from) query.andWhere('stock_entries.created_at', '>=', filters.from);
      if (filters.to) query.andWhere('stock_entries.created_at', '<=', filters.to);
      return query;
    };

    const countQuery = conditions(trx('stock_entries'))
      .count({ total: 'stock_entries.id' })
      .first();
    const offset = (filters.page - 1) * filters.pageSize;
    const itemsQuery = conditions(trx('stock_entries'))
      .join('products', function joinTenantProduct() {
        this.on('products.id', '=', 'stock_entries.product_id')
          .andOn('products.tenant_id', '=', 'stock_entries.tenant_id');
      })
      .leftJoin('warehouse_locations', function joinTenantLocation() {
        this.on('warehouse_locations.id', '=', 'stock_entries.location_id')
          .andOn('warehouse_locations.tenant_id', '=', 'stock_entries.tenant_id');
      })
      .leftJoin('warehouses', function joinTenantWarehouse() {
        this.on('warehouses.id', '=', 'warehouse_locations.warehouse_id')
          .andOn('warehouses.tenant_id', '=', 'warehouse_locations.tenant_id');
      })
      .leftJoin('product_lots', function joinTenantLot() {
        this.on('product_lots.id', '=', 'stock_entries.lot_id')
          .andOn('product_lots.tenant_id', '=', 'stock_entries.tenant_id')
          .andOn('product_lots.product_id', '=', 'stock_entries.product_id');
      })
      .select(
        'stock_entries.id',
        'stock_entries.product_id as productId',
        'stock_entries.location_id as locationId',
        'stock_entries.lot_id as lotId',
        'products.sku as productSku',
        'products.name as productName',
        'warehouses.code as warehouseCode',
        'warehouse_locations.code as locationCode',
        'product_lots.lot_number as lotNumber',
        'stock_entries.operation',
        'stock_entries.quantity',
        'stock_entries.reference_code as referenceCode',
        'stock_entries.reason',
        'stock_entries.metadata',
        'stock_entries.created_at as createdAt',
      )
      .orderBy('stock_entries.created_at', 'desc')
      .orderBy('stock_entries.id', 'desc')
      .limit(filters.pageSize)
      .offset(offset);

    const [countRow, items] = await Promise.all([countQuery, itemsQuery]);
    return { items, totalItems: Number(countRow.total) };
  }

  lockProduct(tenantId, productId, trx) {
    return trx('products')
      .select(
        'id',
        'is_active',
        'unit',
        'lot_tracking_enabled',
        'expiry_tracking_enabled',
        'version',
      )
      .where({ tenant_id: tenantId, id: productId, deleted_at: null })
      .forUpdate()
      .first();
  }

  lockLot(tenantId, productId, lotId, trx) {
    return trx('product_lots')
      .select(
        'id',
        'product_id',
        'lot_number',
        'expires_on',
        'status',
        trx.raw('(expires_on IS NOT NULL AND expires_on < CURRENT_DATE) as "isExpired"'),
      )
      .where({ tenant_id: tenantId, product_id: productId, id: lotId })
      .forUpdate()
      .first();
  }

  findLot(tenantId, productId, lotId, trx) {
    return trx('product_lots')
      .select('id', 'product_id')
      .where({ tenant_id: tenantId, product_id: productId, id: lotId })
      .first();
  }

  findLotById(tenantId, lotId, trx) {
    return trx('product_lots')
      .select('id')
      .where({ tenant_id: tenantId, id: lotId })
      .first();
  }

  findProduct(tenantId, productId, trx) {
    return trx('products')
      .select('id')
      .where({ tenant_id: tenantId, id: productId, deleted_at: null })
      .first();
  }

  async updateProduct(tenantId, productId, expectedVersion, changes, trx) {
    const update = { version: trx.raw('?? + 1', ['version']), updated_at: trx.fn.now() };
    if (Object.hasOwn(changes, 'name')) update.name = changes.name;
    if (Object.hasOwn(changes, 'description')) update.description = changes.description;
    if (Object.hasOwn(changes, 'isActive')) update.is_active = changes.isActive;
    const [row] = await trx('products')
      .where({ tenant_id: tenantId, id: productId, version: expectedVersion })
      .whereNull('deleted_at').update(update).returning(['id']);
    if (!row) return null;
    return trx('products').select(
      'id', 'sku', 'name', 'description', 'unit', 'is_active as isActive',
      'lot_tracking_enabled as lotTrackingEnabled',
      'expiry_tracking_enabled as expiryTrackingEnabled',
      'created_at as createdAt', 'updated_at as updatedAt', 'version',
    ).where({ tenant_id: tenantId, id: productId }).first();
  }

  async hasPositiveStockForProduct(tenantId, productId, trx) {
    return trx('stock_entries').select('location_id')
      .where({ tenant_id: tenantId, product_id: productId })
      .groupBy('location_id', 'lot_id')
      .havingRaw('SUM(CASE WHEN ?? = ? THEN ?? ELSE -?? END) > 0', [
        'operation', 'IN', 'quantity', 'quantity',
      ]).first();
  }

  getProductPublic(tenantId, productId, trx) {
    return trx('products').select(
      'id', 'sku', 'name', 'description', 'unit', 'is_active as isActive',
      'lot_tracking_enabled as lotTrackingEnabled',
      'expiry_tracking_enabled as expiryTrackingEnabled',
      'created_at as createdAt', 'updated_at as updatedAt', 'version',
    ).where({ tenant_id: tenantId, id: productId, deleted_at: null }).first();
  }

  findEntryByIdempotencyKey(tenantId, idempotencyKey, trx) {
    return trx('stock_entries')
      .where({ tenant_id: tenantId, idempotency_key: idempotencyKey })
      .first();
  }

  async getCurrentStock(tenantId, productId, trx, location = null, lotId = null) {
    const query = trx('stock_entries')
      .where({ tenant_id: tenantId, product_id: productId });
    if (lotId) query.andWhere('lot_id', lotId);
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
      })
      .first();

    return Number(row.balance || 0);
  }

  async createEntry(payload, trx) {
    const [entry] = await trx('stock_entries')
      .insert({
        tenant_id: payload.tenantId,
        product_id: payload.productId,
        location_id: payload.locationId,
        lot_id: payload.lotId || null,
        operation: payload.operation,
        quantity: payload.quantity,
        reference_code: payload.referenceCode,
        reason: payload.reason,
        idempotency_key: payload.idempotencyKey,
        created_by: payload.createdBy,
        metadata: JSON.stringify(payload.metadata),
      })
      .onConflict(['tenant_id', 'idempotency_key'])
      .ignore()
      .returning('*');

    if (entry) return { entry, created: true };

    return {
      entry: await this.findEntryByIdempotencyKey(
        payload.tenantId,
        payload.idempotencyKey,
        trx,
      ),
      created: false,
    };
  }
}

Inject(KNEX)(StockRepository, undefined, 0);
Injectable()(StockRepository);

module.exports = { StockRepository };
