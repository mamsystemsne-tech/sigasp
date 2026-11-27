const { ConflictException, Inject, Injectable, NotFoundException } = require('@nestjs/common');
const { isDeepStrictEqual } = require('node:util');
const { TransactionService } = require('../../database/transaction.service');
const { StockRepository } = require('./stock.repository');
const {
  createProductSchema,
  createStockEntrySchema,
  createLocationSchema,
  listProductsSchema,
  listLocationsSchema,
  listStockEntriesSchema,
  createWarehouseSchema,
  listWarehousesSchema,
  uuidSchema,
} = require('./stock.schemas');

class StockService {
  constructor(stockRepository, transactionService) {
    this.stockRepository = stockRepository;
    this.transactionService = transactionService;
  }

  async createProduct(tenantId, userId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const createdBy = userId == null ? null : uuidSchema.parse(userId);
    const product = createProductSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const created = await this.stockRepository.createProduct({
        ...product,
        tenantId: tenant,
        createdBy,
      }, trx);

      if (!created) {
        throw new ConflictException({
          code: 'PRODUCT_SKU_ALREADY_EXISTS',
          message: 'Un produit utilise déjà ce SKU dans ce tenant.',
        });
      }

      await this.stockRepository.recordAudit({
        tenantId: tenant,
        actorUserId: createdBy,
        action: 'stock.product.created',
        entityType: 'product',
        entityId: created.id,
        metadata: {
          sku: created.sku,
          lotTrackingEnabled: product.lotTrackingEnabled,
          expiryTrackingEnabled: product.expiryTrackingEnabled,
        },
      }, trx);

      return created;
    });
  }

  async createWarehouse(tenantId, userId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const createdBy = userId == null ? null : uuidSchema.parse(userId);
    const warehouse = createWarehouseSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const created = await this.stockRepository.createWarehouse({
        ...warehouse,
        tenantId: tenant,
      }, trx);
      if (!created) {
        throw new ConflictException({
          code: 'WAREHOUSE_CODE_ALREADY_EXISTS',
          message: 'Un entrepôt utilise déjà ce code dans ce tenant.',
        });
      }

      await this.stockRepository.recordAudit({
        tenantId: tenant,
        actorUserId: createdBy,
        action: 'stock.warehouse.created',
        entityType: 'warehouse',
        entityId: created.id,
        metadata: { code: created.code },
      }, trx);
      return created;
    });
  }

  async listWarehouses(tenantId, query = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const filters = listWarehousesSchema.parse(query);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const result = await this.stockRepository.listWarehouses(tenant, filters, trx);
      return this.paginatedResult(result, filters);
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async createLocation(tenantId, userId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const createdBy = userId == null ? null : uuidSchema.parse(userId);
    const location = createLocationSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const warehouse = await this.stockRepository.lockWarehouse(
        tenant,
        location.warehouseId,
        trx,
      );
      if (!warehouse || !warehouse.is_active) {
        throw new NotFoundException({
          code: 'WAREHOUSE_NOT_FOUND',
          message: 'Entrepôt introuvable ou inactif.',
        });
      }

      const created = await this.stockRepository.createLocation({
        ...location,
        tenantId: tenant,
      }, trx);
      if (!created) {
        throw new ConflictException({
          code: 'LOCATION_CODE_ALREADY_EXISTS',
          message: 'Un emplacement utilise déjà ce code dans cet entrepôt.',
        });
      }

      await this.stockRepository.recordAudit({
        tenantId: tenant,
        actorUserId: createdBy,
        action: 'stock.location.created',
        entityType: 'warehouse_location',
        entityId: created.id,
        metadata: { warehouseId: warehouse.id, code: created.code },
      }, trx);
      return created;
    });
  }

  async listLocations(tenantId, query = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const filters = listLocationsSchema.parse(query);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const result = await this.stockRepository.listLocations(tenant, filters, trx);
      return this.paginatedResult(result, filters);
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async recordMovement(tenantId, userId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const requestedMovement = createStockEntrySchema.parse(payload);
    return this.transactionService.runForTenant(
      tenant,
      (trx) => this.recordMovementInTransaction(
        tenant,
        userId,
        requestedMovement,
        trx,
      ),
    );
  }

  async recordMovementInTransaction(tenantId, userId, payload, trx, options = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const createdBy = userId == null ? null : uuidSchema.parse(userId);
    const requestedMovement = createStockEntrySchema.parse(payload);
    const requestedLocation = requestedMovement.locationId
      ? await this.stockRepository.lockLocation(tenant, requestedMovement.locationId, trx)
      : await this.stockRepository.ensureUnallocatedLocation(tenant, trx);
    if (!requestedLocation || !requestedLocation.is_active) {
      throw new NotFoundException({
        code: 'LOCATION_NOT_FOUND',
        message: 'Emplacement introuvable ou inactif.',
      });
    }
    if (options.requirePhysicalLocation && requestedLocation.is_virtual) {
      throw new ConflictException({
        code: 'PHYSICAL_LOCATION_REQUIRED',
        message: 'Un emplacement physique est requis pour une réception Procurement.',
      });
    }
    const movement = {
      ...requestedMovement,
      lotId: requestedMovement.lotId || null,
      locationId: requestedLocation.id,
      usesLegacyLocation: !requestedMovement.locationId,
    };

    const existing = await this.stockRepository.findEntryByIdempotencyKey(
      tenant,
      movement.idempotencyKey,
      trx,
    );
    if (existing) return this.resolveIdempotentReplay(existing, movement, createdBy);

    const product = await this.stockRepository.lockProduct(tenant, movement.productId, trx);
    if (!product || !product.is_active) {
      throw new NotFoundException({
        code: 'PRODUCT_NOT_FOUND',
        message: 'Produit introuvable ou inactif.',
      });
    }
    if (options.expectedUnit !== undefined && product.unit !== options.expectedUnit) {
      throw new ConflictException({
        code: 'PRODUCT_UNIT_MISMATCH',
        message: 'L’unité de la ligne de commande diffère de celle du produit.',
      });
    }

    const concurrentReplay = await this.stockRepository.findEntryByIdempotencyKey(
      tenant,
      movement.idempotencyKey,
      trx,
    );
    if (concurrentReplay) {
      return this.resolveIdempotentReplay(concurrentReplay, movement, createdBy);
    }

    const tracksLots = product.lot_tracking_enabled === true;
    if (tracksLots && !movement.lotId) {
      throw new ConflictException({
        code: 'LOT_REQUIRED',
        message: 'Un lot est requis pour ce produit.',
      });
    }
    if (!tracksLots && movement.lotId) {
      throw new ConflictException({
        code: 'PRODUCT_NOT_LOT_TRACKED',
        message: 'Ce produit ne suit pas les mouvements par lot.',
      });
    }

    if (movement.lotId) {
      const lot = await this.stockRepository.lockLot(
        tenant,
        movement.productId,
        movement.lotId,
        trx,
      );
      if (!lot) {
        throw new NotFoundException({
          code: 'LOT_NOT_FOUND',
          message: 'Lot introuvable pour ce produit.',
        });
      }
      if (lot.status !== 'active') {
        throw new ConflictException({
          code: 'LOT_RECALLED',
          message: 'Un lot rappelé ne peut plus être mouvementé.',
        });
      }
      if (lot.isExpired) {
        throw new ConflictException({
          code: 'LOT_EXPIRED',
          message: 'Un lot expiré ne peut plus être mouvementé.',
        });
      }
      if (product.expiry_tracking_enabled === true && !lot.expires_on) {
        throw new ConflictException({
          code: 'LOT_EXPIRY_REQUIRED',
          message: 'Une date d’expiration est requise pour ce produit.',
        });
      }
    }

    const currentStock = await this.stockRepository.getCurrentStock(
      tenant,
      movement.productId,
      trx,
      requestedLocation,
      movement.lotId,
    );
    if (movement.operation === 'OUT' && currentStock < movement.quantity) {
      throw new ConflictException({
        code: 'INSUFFICIENT_STOCK',
        currentStock,
        requested: movement.quantity,
      });
    }

    const result = await this.stockRepository.createEntry({
      ...movement,
      tenantId: tenant,
      createdBy,
    }, trx);

    if (!result.entry) {
      throw new Error('Insertion de mouvement sans résultat après conflit idempotent.');
    }
    if (!result.created) {
      return this.resolveIdempotentReplay(result.entry, movement, createdBy);
    }

    await this.stockRepository.recordAudit({
      tenantId: tenant,
      actorUserId: createdBy,
      action: 'stock.movement.recorded',
      entityType: 'stock_entry',
      entityId: result.entry.id,
      metadata: {
        productId: movement.productId,
        lotId: movement.lotId,
        operation: movement.operation,
        quantity: movement.quantity,
        referenceCode: movement.referenceCode,
      },
    }, trx);

    return result.entry;
  }

  async getCurrentStock(tenantId, productId, locationId = null, lotId = null) {
    const tenant = uuidSchema.parse(tenantId);
    const product = uuidSchema.parse(productId);
    const lot = lotId == null ? null : uuidSchema.parse(lotId);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const found = await this.stockRepository.findProduct(tenant, product, trx);
      if (!found) {
        throw new NotFoundException({
          code: 'PRODUCT_NOT_FOUND',
          message: 'Produit introuvable.',
        });
      }

      let location = null;
      if (locationId) {
        location = await this.stockRepository.findLocation(tenant, uuidSchema.parse(locationId), trx);
        if (!location) {
          throw new NotFoundException({
            code: 'LOCATION_NOT_FOUND',
            message: 'Emplacement introuvable.',
          });
        }
      }
      if (lot) {
        const foundLot = await this.stockRepository.findLot(tenant, product, lot, trx);
        if (!foundLot) {
          throw new NotFoundException({
            code: 'LOT_NOT_FOUND',
            message: 'Lot introuvable pour ce produit.',
          });
        }
      }
      return this.stockRepository.getCurrentStock(tenant, product, trx, location, lot);
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async listProducts(tenantId, query = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const filters = listProductsSchema.parse(query);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const result = await this.stockRepository.listProducts(tenant, filters, trx);
      return this.paginatedResult(result, filters);
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async listMovements(tenantId, query = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const filters = listStockEntriesSchema.parse(query);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const location = filters.locationId
        ? await this.stockRepository.findLocation(tenant, filters.locationId, trx)
        : null;
      if (filters.locationId && !location) {
        throw new NotFoundException({
          code: 'LOCATION_NOT_FOUND',
          message: 'Emplacement introuvable.',
        });
      }
      if (filters.lotId) {
        const lot = await this.stockRepository.findLotById(tenant, filters.lotId, trx);
        if (!lot) {
          throw new NotFoundException({
            code: 'LOT_NOT_FOUND',
            message: 'Lot introuvable.',
          });
        }
      }
      const result = await this.stockRepository.listEntries(tenant, filters, trx, location);
      return this.paginatedResult(result, filters);
    }, { readOnly: true });
  }

  paginatedResult({ items, totalItems }, { page, pageSize }) {
    return {
      items,
      page,
      pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    };
  }

  resolveIdempotentReplay(existing, movement, createdBy) {
    const matches = existing.product_id === movement.productId
      && existing.operation === movement.operation
      && (existing.location_id === movement.locationId
        || (existing.location_id == null && movement.usesLegacyLocation))
      && (existing.lot_id || null) === movement.lotId
      && Number(existing.quantity) === movement.quantity
      && existing.reference_code === movement.referenceCode
      && existing.reason === movement.reason
      && existing.created_by === createdBy
      && isDeepStrictEqual(existing.metadata || {}, movement.metadata);

    if (!matches) {
      throw new ConflictException({
        code: 'IDEMPOTENCY_KEY_REUSED',
        message: 'La clé d’idempotence est déjà associée à un autre mouvement.',
      });
    }

    return existing;
  }
}

Inject(StockRepository)(StockService, undefined, 0);
Inject(TransactionService)(StockService, undefined, 1);
Injectable()(StockService);

module.exports = { StockService };
