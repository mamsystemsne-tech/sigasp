'use strict';

const {
  ConflictException,
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  NotFoundException,
} = require('@nestjs/common');
const { createHash, randomUUID } = require('node:crypto');
const { z } = require('zod');
const { TransactionService } = require('../../database/transaction.service');
const { FinanceService } = require('../finance/finance.service');
const { ProcurementService } = require('../procurement/procurement.service');
const { StockService } = require('../stock/stock.service');
const { OfflineRepository } = require('./offline.repository');
const {
  acknowledgeOutboxSchema,
  listOutboxSchema,
  registerDeviceSchema,
  syncBatchSchema,
  uuidSchema,
} = require('./offline.schemas');

const COMMAND_PERMISSIONS = {
  'stock.movement.record': 'stock:create',
  'procurement.request.create': 'procurement:requests:create',
  'finance.payment.create': 'finance:payments:create',
};

function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
}

function hashPayload(value) {
  return createHash('sha256').update(stableStringify(value)).digest('hex');
}

function isTerminal(status) {
  return ['applied', 'conflict', 'failed'].includes(status);
}

class OfflineService {
  constructor(
    offlineRepository,
    transactionService,
    stockService,
    procurementService,
    financeService,
  ) {
    this.offlineRepository = offlineRepository;
    this.transactionService = transactionService;
    this.stockService = stockService;
    this.procurementService = procurementService;
    this.financeService = financeService;
  }

  requirePermission(actor, permission) {
    if (!actor.permissions?.includes(permission)) {
      throw new ForbiddenException({ code: 'INSUFFICIENT_PERMISSION' });
    }
  }

  async registerDevice(tenantId, actor, payload) {
    const tenant = uuidSchema.parse(tenantId);
    if (!actor.roles?.includes('ORG_ADMIN')) {
      throw new ForbiddenException({ code: 'OFFLINE_DEVICE_MANAGEMENT_FORBIDDEN' });
    }
    const device = registerDeviceSchema.parse(payload);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const existing = await this.offlineRepository.findDevice(tenant, device.deviceId, trx);
      if (existing) {
        if (existing.userId === actor.id
          && existing.name === device.name
          && existing.platform === device.platform
          && existing.clientVersion === device.clientVersion
          && !existing.revokedAt) return existing;
        throw new ConflictException({
          code: 'OFFLINE_DEVICE_ID_REUSED',
          message: 'Cet identifiant d’appareil est déjà utilisé.',
        });
      }
      const created = await this.offlineRepository.createDevice({
        ...device,
        tenantId: tenant,
        userId: actor.id,
        createdBy: actor.id,
      }, trx);
      if (!created) {
        throw new ConflictException({
          code: 'OFFLINE_DEVICE_ID_REUSED',
          message: 'Cet identifiant d’appareil est déjà utilisé.',
        });
      }
      await this.offlineRepository.recordAudit(
        tenant,
        actor.id,
        'offline.device.registered',
        created.id,
        { name: created.name, platform: created.platform },
        trx,
      );
      return created;
    });
  }

  async listDevices(tenantId, actor) {
    const tenant = uuidSchema.parse(tenantId);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const devices = await this.offlineRepository.listDevices(tenant, trx);
      return actor.roles?.includes('ORG_ADMIN')
        ? devices
        : devices.filter((device) => device.userId === actor.id);
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async revokeDevice(tenantId, actor, deviceId) {
    const tenant = uuidSchema.parse(tenantId);
    const id = uuidSchema.parse(deviceId);
    if (!actor.roles?.includes('ORG_ADMIN')) {
      throw new ForbiddenException({ code: 'OFFLINE_DEVICE_MANAGEMENT_FORBIDDEN' });
    }
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const device = await this.offlineRepository.findDevice(tenant, id, trx, { lock: true });
      if (!device) {
        throw new NotFoundException({ code: 'OFFLINE_DEVICE_NOT_FOUND' });
      }
      if (device.revokedAt) return device;
      const revoked = await this.offlineRepository.revokeDevice(tenant, id, trx);
      await this.offlineRepository.recordAudit(
        tenant,
        actor.id,
        'offline.device.revoked',
        id,
        {},
        trx,
      );
      return revoked;
    });
  }

  normalizeBatch(payload) {
    const batch = syncBatchSchema.parse(payload);
    const operations = batch.operations.map((operation) => {
      const suppliedKey = operation.payload.idempotencyKey;
      if (suppliedKey !== undefined && suppliedKey !== operation.operationId) {
        throw new ConflictException({
          code: 'OFFLINE_OPERATION_IDEMPOTENCY_MISMATCH',
          message: 'La clé métier doit correspondre à l’identifiant stable de l’opération.',
        });
      }
      const commandPayload = {
        ...operation.payload,
        idempotencyKey: operation.operationId,
      };
      return {
        ...operation,
        payload: commandPayload,
        payloadHash: hashPayload({
          commandType: operation.commandType,
          payload: commandPayload,
        }),
      };
    });
    return {
      ...batch,
      operations,
      payloadHash: hashPayload({
        batchId: batch.batchId,
        deviceId: batch.deviceId,
        clientVersion: batch.clientVersion,
        operations: operations.map((operation) => ({
          operationId: operation.operationId,
          sequence: operation.sequence,
          commandType: operation.commandType,
          payload: operation.payload,
        })),
      }),
    };
  }

  async prepareBatch(tenantId, actor, batch) {
    return this.transactionService.runForTenant(tenantId, async (trx) => {
      const device = await this.offlineRepository.findDevice(
        tenantId,
        batch.deviceId,
        trx,
        { lock: true },
      );
      if (!device || device.userId !== actor.id) {
        throw new NotFoundException({ code: 'OFFLINE_DEVICE_NOT_FOUND' });
      }
      if (device.revokedAt) {
        throw new ConflictException({ code: 'OFFLINE_DEVICE_REVOKED' });
      }
      const existingBatch = await this.offlineRepository.findBatch(
        tenantId,
        batch.batchId,
        trx,
        { lock: true },
      );
      if (existingBatch) {
        if (existingBatch.deviceId !== batch.deviceId
          || existingBatch.actorUserId !== actor.id
          || existingBatch.payloadHash !== batch.payloadHash
          || Number(existingBatch.operationCount) !== batch.operations.length) {
          throw new ConflictException({
            code: 'OFFLINE_BATCH_ID_REUSED',
            message: 'L’identifiant du lot est déjà associé à un autre contenu.',
          });
        }
        if (existingBatch.status === 'completed') {
          return { response: existingBatch.response, operations: [] };
        }
      } else {
        const firstSequence = Number(device.lastReservedSequence) + 1;
        if (batch.operations[0].sequence !== firstSequence) {
          throw new ConflictException({
            code: 'OFFLINE_SEQUENCE_OUT_OF_ORDER',
            message: 'La première séquence ne correspond pas à la prochaine séquence attendue.',
            expectedSequence: firstSequence,
          });
        }
        await this.offlineRepository.createBatch({
          batchId: batch.batchId,
          tenantId,
          deviceId: batch.deviceId,
          actorUserId: actor.id,
          clientVersion: batch.clientVersion,
          payloadHash: batch.payloadHash,
          operationCount: batch.operations.length,
        }, trx);
      }

      const currentDevice = await this.offlineRepository.findDevice(tenantId, batch.deviceId, trx);
      const reservedSequence = Number(currentDevice.lastReservedSequence);
      let highestSequence = reservedSequence;
      for (const operation of batch.operations) {
        const existing = await this.offlineRepository.findOperation(
          tenantId,
          operation.operationId,
          trx,
        );
        if (existing) {
          const matches = existing.batchId === batch.batchId
            && existing.deviceId === batch.deviceId
            && Number(existing.sequence) === operation.sequence
            && existing.commandType === operation.commandType
            && existing.payloadHash === operation.payloadHash;
          if (!matches) {
            throw new ConflictException({
              code: 'OFFLINE_OPERATION_ID_REUSED',
              message: 'L’identifiant d’opération est déjà associé à un autre contenu.',
            });
          }
          continue;
        }
        const expectedSequence = highestSequence + 1;
        if (operation.sequence !== expectedSequence) {
          throw new ConflictException({
            code: 'OFFLINE_SEQUENCE_OUT_OF_ORDER',
            message: 'Les opérations doivent suivre la séquence réservée de l’appareil.',
            expectedSequence,
          });
        }
        await this.offlineRepository.createOperation({
          id: randomUUID(),
          tenantId,
          deviceId: batch.deviceId,
          batchId: batch.batchId,
          actorUserId: actor.id,
          operationId: operation.operationId,
          sequence: operation.sequence,
          commandType: operation.commandType,
          payloadHash: operation.payloadHash,
          payload: operation.payload,
        }, trx);
        highestSequence = operation.sequence;
      }
      if (highestSequence > reservedSequence) {
        const reserved = await this.offlineRepository.reserveSequence(
          tenantId,
          batch.deviceId,
          reservedSequence,
          highestSequence,
          trx,
        );
        if (!reserved.length) {
          throw new ConflictException({ code: 'OFFLINE_SEQUENCE_RESERVATION_CONFLICT' });
        }
      }
      const operations = await this.offlineRepository.listOperations(
        tenantId,
        batch.batchId,
        trx,
      );
      return { response: null, operations };
    });
  }

  async dispatch(tenantId, actor, operation) {
    if (operation.commandType === 'stock.movement.record') {
      return this.stockService.recordMovement(tenantId, actor.id, operation.payload);
    }
    if (operation.commandType === 'procurement.request.create') {
      return this.procurementService.createRequest(tenantId, actor.id, operation.payload);
    }
    if (operation.commandType === 'finance.payment.create') {
      return this.financeService.createPayment(tenantId, actor.id, operation.payload);
    }
    throw new ConflictException({ code: 'OFFLINE_COMMAND_UNSUPPORTED' });
  }

  commandOutcome(error) {
    if (error instanceof z.ZodError) {
      return {
        status: 'failed',
        errorCode: 'OFFLINE_COMMAND_INVALID',
        result: { code: 'OFFLINE_COMMAND_INVALID', message: 'Le contenu de la commande est invalide.' },
      };
    }
    if (error instanceof HttpException) {
      const status = error.getStatus();
      if (status >= 500) throw error;
      const response = error.getResponse();
      const code = typeof response === 'object' && response && typeof response.code === 'string'
        ? response.code
        : 'OFFLINE_COMMAND_REJECTED';
      const message = typeof response === 'object' && response && typeof response.message === 'string'
        ? response.message
        : 'La commande a été refusée par le domaine.';
      return {
        status: status === 409 ? 'conflict' : 'failed',
        errorCode: code,
        result: { code, message },
      };
    }
    if (error && ['23505', '23514'].includes(error.code)) {
      return {
        status: 'conflict',
        errorCode: 'OFFLINE_DOMAIN_CONFLICT',
        result: {
          code: 'OFFLINE_DOMAIN_CONFLICT',
          message: 'La commande entre en conflit avec un invariant métier.',
        },
      };
    }
    throw error;
  }

  async claim(tenantId, operationId) {
    const claimToken = randomUUID();
    return this.transactionService.runForTenant(tenantId, (trx) => (
      this.offlineRepository.claimOperation(tenantId, operationId, claimToken, trx)
    ));
  }

  async finalize(tenantId, operationId, claimToken, outcome) {
    return this.transactionService.runForTenant(tenantId, (trx) => (
      this.offlineRepository.finalizeOperation(
        tenantId,
        operationId,
        claimToken,
        outcome,
        trx,
      )
    ));
  }

  responseForOperation(operation) {
    return {
      operationId: operation.operationId,
      sequence: Number(operation.sequence),
      status: operation.status,
      result: operation.result,
    };
  }

  async processBatch(tenantId, actor, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const batch = this.normalizeBatch(payload);
    this.requirePermission(actor, 'offline:sync');
    for (const operation of batch.operations) {
      this.requirePermission(actor, COMMAND_PERMISSIONS[operation.commandType]);
    }
    const prepared = await this.prepareBatch(tenant, actor, batch);
    if (prepared.response) return prepared.response;

    const results = [];
    for (const operation of prepared.operations) {
      if (isTerminal(operation.status)) {
        results.push(this.responseForOperation(operation));
        continue;
      }
      const claim = await this.claim(tenant, operation.operationId);
      if (claim.state === 'complete') {
        results.push(this.responseForOperation(claim.operation));
        continue;
      }
      if (claim.state === 'busy' || claim.state === 'waiting') {
        results.push({
          operationId: operation.operationId,
          sequence: Number(operation.sequence),
          status: 'pending',
        });
        break;
      }
      if (claim.state === 'revoked') {
        throw new ConflictException({ code: 'OFFLINE_DEVICE_REVOKED' });
      }
      if (claim.state !== 'claimed') {
        throw new ConflictException({ code: 'OFFLINE_OPERATION_UNAVAILABLE' });
      }

      let outcome;
      try {
        const result = await this.dispatch(tenant, actor, claim.operation);
        outcome = { status: 'applied', result: { value: result } };
      } catch (error) {
        outcome = this.commandOutcome(error);
      }
      const finalized = await this.finalize(
        tenant,
        operation.operationId,
        claim.operation.claimToken,
        outcome,
      );
      if (!finalized) {
        const current = await this.transactionService.runForTenant(tenant, (trx) => (
          this.offlineRepository.findOperation(tenant, operation.operationId, trx)
        ), { isolationLevel: 'repeatable read', readOnly: true });
        if (!current || !isTerminal(current.status)) {
          results.push({
            operationId: operation.operationId,
            sequence: Number(operation.sequence),
            status: 'pending',
          });
          break;
        }
        results.push(this.responseForOperation(current));
      } else {
        results.push(this.responseForOperation(finalized));
      }
    }

    const complete = results.length === batch.operations.length
      && results.every((result) => isTerminal(result.status));
    const response = {
      batchId: batch.batchId,
      deviceId: batch.deviceId,
      status: complete ? 'completed' : 'processing',
      processed: results.filter((result) => isTerminal(result.status)).length,
      results,
    };
    if (complete) {
      await this.transactionService.runForTenant(tenant, (trx) => (
        this.offlineRepository.completeBatch(tenant, batch.batchId, response, trx)
      ));
    }
    return response;
  }

  async listOutbox(tenantId, actor, query) {
    const tenant = uuidSchema.parse(tenantId);
    const filters = listOutboxSchema.parse(query);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const device = await this.offlineRepository.findDevice(
        tenant,
        filters.deviceId,
        trx,
      );
      if (!device || device.userId !== actor.id) {
        throw new NotFoundException({ code: 'OFFLINE_DEVICE_NOT_FOUND' });
      }
      const items = await this.offlineRepository.listOutbox(
        tenant,
        filters.deviceId,
        filters.after,
        filters.pageSize,
        trx,
      );
      return { items, pageSize: filters.pageSize };
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async acknowledgeOutbox(tenantId, actor, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const input = acknowledgeOutboxSchema.parse(payload);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const device = await this.offlineRepository.findDevice(tenant, input.deviceId, trx);
      if (!device || device.userId !== actor.id) {
        throw new NotFoundException({ code: 'OFFLINE_DEVICE_NOT_FOUND' });
      }
      return this.offlineRepository.acknowledgeOutbox(
        tenant,
        input.deviceId,
        input.through,
        trx,
      );
    });
  }
}

Inject(OfflineRepository)(OfflineService, undefined, 0);
Inject(TransactionService)(OfflineService, undefined, 1);
Inject(StockService)(OfflineService, undefined, 2);
Inject(ProcurementService)(OfflineService, undefined, 3);
Inject(FinanceService)(OfflineService, undefined, 4);
Injectable()(OfflineService);

module.exports = { OfflineService, stableStringify, hashPayload };
