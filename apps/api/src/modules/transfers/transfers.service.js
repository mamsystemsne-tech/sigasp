'use strict';

const { ConflictException, Inject, Injectable, NotFoundException } = require('@nestjs/common');
const { randomUUID } = require('node:crypto');
const { StockRepository } = require('../stock/stock.repository');
const { TransactionService } = require('../../database/transaction.service');
const { WorkflowService } = require('../workflow/workflow.service');
const { TransfersRepository } = require('./transfers.repository');
const {
  createTransferSchema,
  listTransfersSchema,
  uuidSchema,
} = require('./transfers.schemas');

class TransfersService {
  constructor(transfersRepository, stockRepository, transactionService, workflowService) {
    this.transfersRepository = transfersRepository;
    this.stockRepository = stockRepository;
    this.transactionService = transactionService;
    this.workflowService = workflowService;
  }

  async createTransfer(tenantId, userId, payload, requestId) {
    const tenant = uuidSchema.parse(tenantId);
    const createdBy = userId == null ? null : uuidSchema.parse(userId);
    const transfer = createTransferSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const replay = await this.transfersRepository.findByIdempotencyKey(
        tenant,
        transfer.idempotencyKey,
        trx,
      );
      if (replay) {
        return this.resolveIdempotentReplay(
          await this.transfersRepository.getTransfer(tenant, replay.id, trx),
          transfer,
          createdBy,
        );
      }

      const locations = await this.transfersRepository.lockLocations(
        tenant,
        [transfer.sourceLocationId, transfer.destinationLocationId],
        trx,
      );
      const source = locations.find((location) => location.id === transfer.sourceLocationId);
      const destination = locations.find((location) => location.id === transfer.destinationLocationId);
      if (!source || !destination) {
        throw new NotFoundException({
          code: 'TRANSFER_LOCATION_NOT_FOUND',
          message: 'Un emplacement du transfert est introuvable.',
        });
      }
      if (!source.is_active || !destination.is_active) {
        throw new ConflictException({
          code: 'TRANSFER_LOCATION_INACTIVE',
          message: 'Les emplacements du transfert doivent être actifs.',
        });
      }
      const productIds = [...new Set(transfer.lines.map((line) => line.productId))].sort();
      const products = await this.transfersRepository.lockProducts(tenant, productIds, trx);
      if (products.length !== productIds.length
        || products.some((product) => !product.is_active)) {
        throw new NotFoundException({
          code: 'TRANSFER_PRODUCT_NOT_FOUND',
          message: 'Un produit du transfert est introuvable ou inactif.',
        });
      }

      const concurrentReplay = await this.transfersRepository.findByIdempotencyKey(
        tenant,
        transfer.idempotencyKey,
        trx,
      );
      if (concurrentReplay) {
        return this.resolveIdempotentReplay(
          await this.transfersRepository.getTransfer(tenant, concurrentReplay.id, trx),
          transfer,
          createdBy,
        );
      }

      await this.validateLineLots(tenant, transfer.lines, products, trx);

      const created = await this.transfersRepository.createTransfer({
        ...transfer,
        tenantId: tenant,
        createdBy,
        warehouseId: source.warehouse_id,
        destinationWarehouseId: destination.warehouse_id,
      }, trx);
      if (!created) {
        const conflicting = await this.transfersRepository.findByIdempotencyKey(
          tenant,
          transfer.idempotencyKey,
          trx,
        );
        if (!conflicting) {
          throw new Error('Insertion de transfert sans résultat après conflit idempotent.');
        }
        return this.resolveIdempotentReplay(
          await this.transfersRepository.getTransfer(tenant, conflicting.id, trx),
          transfer,
          createdBy,
        );
      }

      await this.transfersRepository.recordAudit({
        tenantId: tenant,
        actorUserId: createdBy,
        action: 'stock.transfer.created',
        entityId: created.id,
        metadata: {
          fromStatus: null,
          toStatus: 'pending',
          sourceLocationId: created.sourceLocationId,
          destinationLocationId: created.destinationLocationId,
          sourceWarehouseId: source.warehouse_id,
          destinationWarehouseId: destination.warehouse_id,
          lineCount: created.lines.length,
          lines: created.lines.map((line) => ({
            productId: line.productId,
            lotId: line.lotId,
            quantity: line.quantity,
          })),
          approvalDefinitionId: transfer.approvalDefinitionId || null,
          ...(requestId ? { requestId } : {}),
        },
      }, trx);
      if (transfer.approvalDefinitionId) {
        const approvalInstance = await this.workflowService.createInstanceInTransaction(
          tenant,
          createdBy,
          {
            definitionId: transfer.approvalDefinitionId,
            subjectType: 'STOCK_TRANSFER',
            subjectId: created.id,
            idempotencyKey: randomUUID(),
            metadata: { source: 'stock_transfer' },
          },
          trx,
          { allowStockTransfer: true },
        );
        await this.transfersRepository.recordAudit({
          tenantId: tenant,
          actorUserId: createdBy,
          action: 'stock.transfer.approval.requested',
          entityId: created.id,
          metadata: {
            workflowInstanceId: approvalInstance.id,
            approvalDefinitionId: transfer.approvalDefinitionId,
            ...(requestId ? { requestId } : {}),
          },
        }, trx);
        return this.transfersRepository.getTransfer(tenant, created.id, trx);
      }
      return created;
    });
  }

  async listTransfers(tenantId, query = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const filters = listTransfersSchema.parse(query);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const result = await this.transfersRepository.listTransfers(tenant, filters, trx);
      return {
        ...result,
        page: filters.page,
        pageSize: filters.pageSize,
        totalPages: Math.ceil(result.totalItems / filters.pageSize),
      };
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async getTransfer(tenantId, transferId) {
    const tenant = uuidSchema.parse(tenantId);
    const id = uuidSchema.parse(transferId);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const transfer = await this.transfersRepository.getTransfer(tenant, id, trx);
      if (!transfer) {
        throw new NotFoundException({
          code: 'TRANSFER_NOT_FOUND',
          message: 'Transfert introuvable.',
        });
      }
      return transfer;
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async executeTransfer(tenantId, userId, transferId, requestId) {
    const tenant = uuidSchema.parse(tenantId);
    const actorUserId = userId == null ? null : uuidSchema.parse(userId);
    const id = uuidSchema.parse(transferId);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const transfer = await this.transfersRepository.findTransfer(tenant, id, trx, true);
      if (!transfer) {
        throw new NotFoundException({
          code: 'TRANSFER_NOT_FOUND',
          message: 'Transfert introuvable.',
        });
      }
      if (transfer.status === 'completed') {
        return this.transfersRepository.getTransfer(tenant, id, trx);
      }
      if (transfer.status !== 'pending') {
        throw new ConflictException({
          code: 'TRANSFER_NOT_PENDING',
          message: 'Seul un transfert en attente peut être exécuté.',
        });
      }

      const approvalInstances = await this.workflowService.findInstancesBySubjectInTransaction(
        tenant,
        'STOCK_TRANSFER',
        id,
        trx,
      );
      if (approvalInstances.some((instance) => instance.state !== 'approved')) {
        throw new ConflictException({
          code: 'TRANSFER_APPROVAL_REQUIRED',
          message: 'Toutes les approbations liées doivent être approuvées avant exécution.',
        });
      }

      const lines = await this.transfersRepository.findLines(tenant, id, trx);
      const locations = await this.transfersRepository.lockLocations(
        tenant,
        [transfer.source_location_id, transfer.destination_location_id],
        trx,
      );
      const source = locations.find((location) => location.id === transfer.source_location_id);
      const destination = locations.find((location) => location.id === transfer.destination_location_id);
      if (!source || !destination || !source.is_active || !destination.is_active) {
        throw new ConflictException({
          code: 'TRANSFER_LOCATION_INACTIVE',
          message: 'Les emplacements du transfert doivent rester actifs à l’exécution.',
        });
      }
      if (source.warehouse_id !== transfer.warehouse_id
        || destination.warehouse_id !== transfer.destination_warehouse_id) {
        throw new ConflictException({
          code: 'TRANSFER_LOCATION_SCOPE_CHANGED',
          message: 'L’entrepôt associé à un emplacement a changé depuis la création.',
        });
      }

      const products = await this.transfersRepository.lockProducts(
        tenant,
        lines.map((line) => line.productId),
        trx,
      );
      const productIds = [...new Set(lines.map((line) => line.productId))];
      if (products.length !== productIds.length || products.some((product) => !product.is_active)) {
        throw new ConflictException({
          code: 'TRANSFER_PRODUCT_INACTIVE',
          message: 'Tous les produits du transfert doivent être actifs.',
        });
      }

      await this.validateLineLots(tenant, lines, products, trx);

      for (const line of lines) {
        const available = await this.stockRepository.getCurrentStock(
          tenant,
          line.productId,
          trx,
          source,
          line.lotId,
        );
        if (available < line.quantity) {
          throw new ConflictException({
            code: 'INSUFFICIENT_STOCK',
            productId: line.productId,
            currentStock: available,
            requested: line.quantity,
          });
        }
      }

      for (const line of lines) {
        for (const [operation, location, direction] of [
          ['OUT', source, 'source'],
          ['IN', destination, 'destination'],
        ]) {
          const result = await this.stockRepository.createEntry({
            tenantId: tenant,
            productId: line.productId,
            lotId: line.lotId,
            locationId: location.id,
            operation,
            quantity: line.quantity,
            referenceCode: id,
            reason: transfer.reason,
            idempotencyKey: randomUUID(),
            createdBy: actorUserId,
            metadata: {
              transferId: id,
              transferLineId: line.id,
              direction,
            },
          }, trx);
          if (!result.entry || !result.created) {
            throw new Error('Écriture de transfert non créée malgré le verrou du transfert.');
          }
          await this.stockRepository.recordAudit({
            tenantId: tenant,
            actorUserId,
            action: 'stock.transfer.movement.recorded',
            entityType: 'stock_entry',
            entityId: result.entry.id,
            metadata: {
              transferId: id,
              transferLineId: line.id,
              productId: line.productId,
              lotId: line.lotId,
              direction,
              operation,
              quantity: line.quantity,
              locationId: location.id,
              ...(requestId ? { requestId } : {}),
            },
          }, trx);
        }
      }

      const updated = await this.transfersRepository.updateStatus(
        tenant,
        id,
        'completed',
        trx,
      );
      if (!updated.length) {
        throw new ConflictException({
          code: 'TRANSFER_NOT_PENDING',
          message: 'Le transfert a déjà quitté son état en attente.',
        });
      }
      await this.transfersRepository.recordAudit({
        tenantId: tenant,
        actorUserId,
        action: 'stock.transfer.completed',
        entityId: id,
        metadata: {
          fromStatus: 'pending',
          toStatus: 'completed',
          sourceLocationId: source.id,
          destinationLocationId: destination.id,
          sourceWarehouseId: source.warehouse_id,
          destinationWarehouseId: destination.warehouse_id,
          lineCount: lines.length,
          ...(requestId ? { requestId } : {}),
        },
      }, trx);
      return this.transfersRepository.getTransfer(tenant, id, trx);
    });
  }

  async cancelTransfer(tenantId, userId, transferId, requestId) {
    const tenant = uuidSchema.parse(tenantId);
    const actorUserId = userId == null ? null : uuidSchema.parse(userId);
    const id = uuidSchema.parse(transferId);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const transfer = await this.transfersRepository.findTransfer(tenant, id, trx, true);
      if (!transfer) {
        throw new NotFoundException({
          code: 'TRANSFER_NOT_FOUND',
          message: 'Transfert introuvable.',
        });
      }
      if (transfer.status === 'cancelled') {
        return this.transfersRepository.getTransfer(tenant, id, trx);
      }
      if (transfer.status !== 'pending') {
        throw new ConflictException({
          code: 'TRANSFER_NOT_PENDING',
          message: 'Seul un transfert en attente peut être annulé.',
        });
      }

      const updated = await this.transfersRepository.updateStatus(
        tenant,
        id,
        'cancelled',
        trx,
      );
      if (!updated.length) {
        throw new ConflictException({
          code: 'TRANSFER_NOT_PENDING',
          message: 'Le transfert a déjà quitté son état en attente.',
        });
      }
      await this.transfersRepository.recordAudit({
        tenantId: tenant,
        actorUserId,
        action: 'stock.transfer.cancelled',
        entityId: id,
        metadata: {
          fromStatus: 'pending',
          toStatus: 'cancelled',
          reason: 'cancelled_before_execution',
          sourceLocationId: transfer.source_location_id,
          destinationLocationId: transfer.destination_location_id,
          sourceWarehouseId: transfer.warehouse_id,
          destinationWarehouseId: transfer.destination_warehouse_id,
          ...(requestId ? { requestId } : {}),
        },
      }, trx);
      return this.transfersRepository.getTransfer(tenant, id, trx);
    });
  }

  resolveIdempotentReplay(existing, request, createdBy) {
    const existingLines = (existing?.lines || [])
      .map((line) => ({
        productId: line.productId,
        lotId: line.lotId || null,
        quantity: line.quantity,
      }))
      .sort((left, right) => left.productId.localeCompare(right.productId)
        || String(left.lotId || '').localeCompare(String(right.lotId || '')));
    const requestedLines = request.lines
      .map((line) => ({
        productId: line.productId,
        lotId: line.lotId || null,
        quantity: line.quantity,
      }))
      .sort((left, right) => left.productId.localeCompare(right.productId)
        || String(left.lotId || '').localeCompare(String(right.lotId || '')));
    const existingApprovalDefinitionIds = (existing?.workflowInstances || [])
      .map((instance) => instance.definitionId)
      .sort();
    const requestedApprovalDefinitionIds = request.approvalDefinitionId
      ? [request.approvalDefinitionId]
      : [];
    const matches = existing
      && existing.sourceLocationId === request.sourceLocationId
      && existing.destinationLocationId === request.destinationLocationId
      && existing.reason === request.reason
      && existing.createdBy === createdBy
      && JSON.stringify(existingApprovalDefinitionIds)
        === JSON.stringify(requestedApprovalDefinitionIds)
      && JSON.stringify(existingLines) === JSON.stringify(requestedLines);

    if (!matches) {
      throw new ConflictException({
        code: 'IDEMPOTENCY_KEY_REUSED',
        message: 'La clé d’idempotence est déjà associée à un autre transfert.',
      });
    }
    return existing;
  }

  async validateLineLots(tenantId, lines, products, trx) {
    const productsById = new Map(products.map((product) => [product.id, product]));
    const orderedLines = [...lines].sort((left, right) => (
      left.productId.localeCompare(right.productId)
      || String(left.lotId || '').localeCompare(String(right.lotId || ''))
    ));

    for (const line of orderedLines) {
      const product = productsById.get(line.productId);
      const tracksLots = product.lot_tracking_enabled === true;
      if (tracksLots && !line.lotId) {
        throw new ConflictException({
          code: 'LOT_REQUIRED',
          message: 'Un lot est requis pour chaque ligne de ce produit.',
        });
      }
      if (!tracksLots && line.lotId) {
        throw new ConflictException({
          code: 'PRODUCT_NOT_LOT_TRACKED',
          message: 'Ce produit ne suit pas les mouvements par lot.',
        });
      }
    }

    for (const line of orderedLines) {
      if (!line.lotId) continue;
      const product = productsById.get(line.productId);
      const lot = await this.stockRepository.lockLot(
        tenantId,
        line.productId,
        line.lotId,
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
          message: 'Un lot rappelé ne peut plus être transféré.',
        });
      }
      if (lot.isExpired) {
        throw new ConflictException({
          code: 'LOT_EXPIRED',
          message: 'Un lot expiré ne peut plus être transféré.',
        });
      }
      if (product.expiry_tracking_enabled === true && !lot.expires_on) {
        throw new ConflictException({
          code: 'LOT_EXPIRY_REQUIRED',
          message: 'Une date d’expiration est requise pour ce produit.',
        });
      }
    }
  }
}

Inject(TransfersRepository)(TransfersService, undefined, 0);
Inject(StockRepository)(TransfersService, undefined, 1);
Inject(TransactionService)(TransfersService, undefined, 2);
Inject(WorkflowService)(TransfersService, undefined, 3);
Injectable()(TransfersService);

module.exports = { TransfersService };
