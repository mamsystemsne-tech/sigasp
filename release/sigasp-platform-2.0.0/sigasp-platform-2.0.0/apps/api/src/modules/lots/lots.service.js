'use strict';

const {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} = require('@nestjs/common');
const { TransactionService } = require('../../database/transaction.service');
const { uuidSchema, createLotSchema, listLotsSchema, recallLotSchema } = require('./lots.schemas');
const { LotsRepository } = require('./lots.repository');

class LotsService {
  constructor(lotsRepository, transactionService) {
    this.lotsRepository = lotsRepository;
    this.transactionService = transactionService;
  }

  async createLot(tenantId, userId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const createdBy = userId == null ? null : uuidSchema.parse(userId);
    const lot = createLotSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const replay = await this.lotsRepository.findByIdempotencyKey(
        tenant,
        lot.idempotencyKey,
        trx,
      );
      if (replay) return this.resolveCreateReplay(replay, lot, createdBy);

      const product = await this.lotsRepository.lockProduct(tenant, lot.productId, trx);
      if (!product || !product.is_active) {
        throw new NotFoundException({
          code: 'PRODUCT_NOT_FOUND',
          message: 'Produit introuvable ou inactif.',
        });
      }
      if (product.lot_tracking_enabled !== true) {
        throw new ConflictException({
          code: 'PRODUCT_NOT_LOT_TRACKED',
          message: 'Le produit doit être configuré pour le suivi par lot.',
        });
      }
      if (product.expiry_tracking_enabled === true && !lot.expiresOn) {
        throw new ConflictException({
          code: 'LOT_EXPIRY_REQUIRED',
          message: 'Une date d’expiration est requise pour ce produit.',
        });
      }

      const concurrentReplay = await this.lotsRepository.findByIdempotencyKey(
        tenant,
        lot.idempotencyKey,
        trx,
      );
      if (concurrentReplay) {
        return this.resolveCreateReplay(concurrentReplay, lot, createdBy);
      }

      const created = await this.lotsRepository.createLot({
        ...lot,
        tenantId: tenant,
        createdBy,
      }, trx);
      if (!created) {
        const replayAfterConflict = await this.lotsRepository.findByIdempotencyKey(
          tenant,
          lot.idempotencyKey,
          trx,
        );
        if (replayAfterConflict) {
          return this.resolveCreateReplay(replayAfterConflict, lot, createdBy);
        }
        const duplicateNumber = await this.lotsRepository.findByNumber(
          tenant,
          lot.productId,
          lot.lotNumber,
          trx,
        );
        if (duplicateNumber) {
          throw new ConflictException({
            code: 'LOT_NUMBER_ALREADY_EXISTS',
            message: 'Ce numéro de lot existe déjà pour ce produit.',
          });
        }
        throw new Error('Insertion de lot sans résultat après conflit idempotent.');
      }

      await this.lotsRepository.recordAudit({
        tenantId: tenant,
        actorUserId: createdBy,
        action: 'stock.lot.created',
        entityId: created.id,
        metadata: {
          productId: created.product_id,
          lotNumber: created.lot_number,
          expiresOn: created.expires_on,
        },
      }, trx);
      return created;
    });
  }

  async listLots(tenantId, query = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const filters = listLotsSchema.parse(query);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const result = await this.lotsRepository.listLots(tenant, filters, trx);
      return {
        ...result,
        page: filters.page,
        pageSize: filters.pageSize,
        totalPages: Math.ceil(result.totalItems / filters.pageSize),
      };
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async recallLot(tenantId, userId, lotId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const actorUserId = userId == null ? null : uuidSchema.parse(userId);
    const id = uuidSchema.parse(lotId);
    const { reason } = recallLotSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const lot = await this.lotsRepository.findLot(tenant, id, trx, true);
      if (!lot) {
        throw new NotFoundException({
          code: 'LOT_NOT_FOUND',
          message: 'Lot introuvable.',
        });
      }
      if (lot.status === 'recalled') {
        if (lot.recall_reason !== reason) {
          throw new ConflictException({
            code: 'LOT_ALREADY_RECALLED',
            message: 'Le lot a déjà été rappelé avec un autre motif.',
          });
        }
        return lot;
      }

      const recalled = await this.lotsRepository.recallLot(
        tenant,
        id,
        actorUserId,
        reason,
        trx,
      );
      if (!recalled) {
        throw new ConflictException({
          code: 'LOT_ALREADY_RECALLED',
          message: 'Le lot a déjà été rappelé.',
        });
      }
      await this.lotsRepository.recordAudit({
        tenantId: tenant,
        actorUserId,
        action: 'stock.lot.recalled',
        entityId: id,
        metadata: { productId: lot.product_id, reason },
      }, trx);
      return recalled;
    });
  }

  async getLotBalance(tenantId, lotId, locationId = null) {
    const tenant = uuidSchema.parse(tenantId);
    const id = uuidSchema.parse(lotId);
    const location = locationId == null ? null : uuidSchema.parse(locationId);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const lot = await this.lotsRepository.findLot(tenant, id, trx);
      if (!lot) {
        throw new NotFoundException({
          code: 'LOT_NOT_FOUND',
          message: 'Lot introuvable.',
        });
      }
      let foundLocation = null;
      if (location) {
        foundLocation = await this.lotsRepository.findLocation(tenant, location, trx);
        if (!foundLocation) {
          throw new NotFoundException({
            code: 'LOCATION_NOT_FOUND',
            message: 'Emplacement introuvable.',
          });
        }
      }
      return {
        lotId: lot.id,
        productId: lot.product_id,
        locationId: location,
        balance: await this.lotsRepository.getBalance(tenant, lot, trx, foundLocation),
      };
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  resolveCreateReplay(existing, lot, createdBy) {
    const matches = existing.product_id === lot.productId
      && existing.lot_number === lot.lotNumber
      && this.normalizeDate(existing.manufactured_on)
        === (lot.manufacturedOn || null)
      && this.normalizeDate(existing.expires_on)
        === (lot.expiresOn || null)
      && existing.created_by === createdBy;
    if (!matches) {
      throw new ConflictException({
        code: 'IDEMPOTENCY_KEY_REUSED',
        message: 'La clé d’idempotence est déjà associée à un autre lot.',
      });
    }
    return existing;
  }

  normalizeDate(value) {
    if (value == null) return null;
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    return String(value).slice(0, 10);
  }
}

Inject(LotsRepository)(LotsService, undefined, 0);
Inject(TransactionService)(LotsService, undefined, 1);
Injectable()(LotsService);

module.exports = { LotsService };
