/**
 * Service layer for sync.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const crypto = require("crypto");
const { z } = require("../../common/schemas");
const { createError } = require("../../common/errors");
const { validate } = require("../../common/validation");

const syncItemSchema = z.object({
  operationId: z.string().min(4),
  tableName: z.enum(["products", "suppliers", "stock_entries", "purchases", "payments"]),
  operation: z.enum(["INSERT", "UPDATE", "DELETE"]),
  recordId: z.union([z.number(), z.string()]).optional(),
  payload: z.record(z.any()).default({}),
  updatedAt: z.string().optional(),
  originNode: z.string().min(2)
});

const syncBatchSchema = z.object({
  deviceId: z.string().min(8),
  clientVersion: z.string().min(1),
  changes: z.array(syncItemSchema).min(1)
});

function stableStringify(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }

  const keys = Object.keys(value).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
}

function computePayloadHash(payload) {
  return crypto.createHash("sha256").update(stableStringify(payload)).digest("hex");
}

function getBatchStatus(results) {
  const applied = results.filter((result) => result.status === "applied").length;
  const failed = results.filter((result) => result.status === "failed").length;
  const conflicts = results.filter((result) => result.status === "conflict").length;

  if (applied === results.length) {
    return "APPLIED";
  }

  if (applied > 0) {
    return "PARTIAL";
  }

  return failed > 0 ? "FAILED" : "PARTIAL";
}

function buildSyncService({
  syncRepository,
  productsService,
  suppliersService,
  stockService,
  purchasesService,
  paymentsService
}) {
  const handlers = {
    products: productsService,
    suppliers: suppliersService,
    stock_entries: stockService,
    purchases: purchasesService,
    payments: paymentsService
  };

  async function createThroughHandler(change, target, actor, executor) {
    if (change.tableName === "products" || change.tableName === "suppliers") {
      return target.create(change.payload, actor, executor);
    }

    return target.create(change.payload, Number(actor.sub), actor, executor);
  }

  async function detectConflict(change, actor, executor) {
    if (!change.recordId || change.operation === "INSERT" || !change.updatedAt) {
      return null;
    }

    const current = await syncRepository.getRecordVersion(
      change.tableName,
      Number(change.recordId),
      actor.organizationId,
      actor.tenantId ?? actor.tenant_id,
      executor
    );

    if (!current?.updatedAt) {
      return null;
    }

    const incomingTime = new Date(change.updatedAt).getTime();
    const currentTime = new Date(current.updatedAt).getTime();

    if (Number.isNaN(incomingTime) || Number.isNaN(currentTime)) {
      return null;
    }

    if (incomingTime < currentTime) {
      return {
        operationId: change.operationId,
        status: "conflict",
        reason: "server-newer",
        serverUpdatedAt: current.updatedAt
      };
    }

    return null;
  }

  async function applyOne(change, actor, executor) {
    if (change.operation !== "INSERT" && (change.recordId === undefined || change.recordId === null)) {
      throw createError("recordId est requis pour UPDATE et DELETE", 400);
    }

    const existing = await syncRepository.findByOperationId(
      change.operationId,
      actor.organizationId,
      actor.tenantId ?? actor.tenant_id,
      executor
    );

    if (existing?.applied) {
      return {
        operationId: change.operationId,
        status: "skipped",
        reason: "already-applied"
      };
    }

    const target = handlers[change.tableName];
    if (!target) {
      throw createError(`Table sync non supportee: ${change.tableName}`, 400);
    }

    const conflict = await detectConflict(change, actor, executor);

    if (conflict) {
      await syncRepository.saveLog(
        {
          operationId: change.operationId,
          tableName: change.tableName,
          operation: change.operation,
          payload: change.payload,
          originNode: change.originNode,
          organizationId: actor.organizationId,
          tenantId: actor.tenantId ?? actor.tenant_id,
          applied: false,
          conflictNote: `conflict:${conflict.reason}`
        },
        executor
      );

      return conflict;
    }

    try {
      if (change.operation === "INSERT") {
        await createThroughHandler(change, target, actor, executor);
      } else if (change.operation === "UPDATE") {
        await target.update(
          Number(change.recordId),
          actor.organizationId,
          actor.tenantId ?? actor.tenant_id,
          change.payload,
          executor
        );
      } else if (change.operation === "DELETE") {
        await target.remove(
          Number(change.recordId),
          actor.organizationId,
          actor.tenantId ?? actor.tenant_id,
          executor
        );
      }
    } catch (error) {
      const isConflict = error?.statusCode === 409 || error?.code === "23505";
      const result = {
        operationId: change.operationId,
        status: isConflict ? "conflict" : "failed",
        reason: isConflict ? "constraint-conflict" : error.message
      };

      const syncError = new Error(result.reason);
      syncError.syncResult = result;
      throw syncError;
    }

    await syncRepository.saveLog(
      {
        operationId: change.operationId,
        tableName: change.tableName,
        operation: change.operation,
        payload: change.payload,
        originNode: change.originNode,
        organizationId: actor.organizationId,
        tenantId: actor.tenantId ?? actor.tenant_id,
        applied: true,
        conflictNote: "last-write-wins"
      },
      executor
    );

    return {
      operationId: change.operationId,
      status: "applied"
    };
  }

  async function handleChange(change, actor, executor, logExecutor) {
    try {
      if (typeof executor.transaction === "function") {
        return await executor.transaction(async (trx) => applyOne(change, actor, trx));
      }

      return await applyOne(change, actor, executor);
    } catch (error) {
      if (error?.syncResult) {
        const result = error.syncResult;
        await syncRepository.saveLog(
          {
            operationId: result.operationId,
            tableName: change.tableName,
            operation: change.operation,
            payload: change.payload,
            originNode: change.originNode,
            organizationId: actor.organizationId,
            tenantId: actor.tenantId ?? actor.tenant_id,
            applied: false,
            conflictNote: result.reason
          },
          logExecutor
        );
        return result;
      }

      console.error(`Transaction failed for operation ${change.operationId}:`, error);
      await syncRepository.saveLog(
        {
          operationId: change.operationId,
          tableName: change.tableName,
          operation: change.operation,
          payload: change.payload,
          originNode: change.originNode,
          organizationId: actor.organizationId,
          tenantId: actor.tenantId ?? actor.tenant_id,
          applied: false,
          conflictNote: `transaction-error:${error.message}`
        },
        logExecutor
      );

      return {
        operationId: change.operationId,
        status: "failed",
        reason: `transaction-error: ${error.message}`
      };
    }
  }

  return {
    async processBatch(payload, actor, executor) {
      const input = validate(syncBatchSchema, payload);
      const deviceRegistryAvailable = await syncRepository.isDeviceRegistryAvailable(executor);
      const registeredDevice = await syncRepository.findDevice(
        input.deviceId,
        actor.organizationId,
        actor.tenantId ?? actor.tenant_id,
        executor
      );

      if (deviceRegistryAvailable && !registeredDevice) {
        // allow platform administrators to bypass device registration
        if (!(actor && (actor.role === 'SUPER_ADMIN' || actor.role === 'ADMIN'))) {
          throw createError("Device non enregistre", 400);
        }
      }

      const results = [];
      for (const change of input.changes) {
        const result = await handleChange(change, actor, executor, executor);
        results.push(result);
      }

      const batchId = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
      await syncRepository.logBatch(
        {
          id: batchId,
          tenantId: actor.tenantId ?? actor.tenant_id ?? null,
          organizationId: actor.organizationId,
          deviceId: input.deviceId,
          clientVersion: input.clientVersion,
          payloadHash: computePayloadHash(input.changes),
          status: getBatchStatus(results),
          lastError: results
            .filter((result) => result.status === "failed")
            .map((result) => result.reason)
            .filter(Boolean)
            .join("; ")
        },
        executor
      );

      for (let i = 0; i < results.length; i++) {
        const result = results[i];
        const change = input.changes[i] || {};

        const historyRecord = {
          operationId: result.operationId,
          tableName: result.tableName || change.tableName || null,
          operation: result.operation || change.operation || null,
          payload: result.payload || change.payload || null,
          originNode: result.originNode || change.originNode || input.deviceId,
          applied: result.status === 'applied',
          lastAttemptAt: new Date().toISOString(),
          appliedAt: result.status === 'applied' ? new Date().toISOString() : null,
          conflictNote: result.reason || null,
          tenantId: actor.tenantId ?? actor.tenant_id,
          organizationId: actor.organizationId
        };

        if (typeof syncRepository.saveHistory === 'function') {
          await syncRepository.saveHistory(historyRecord, executor);
        } else if (typeof syncRepository.saveLog === 'function') {
          // fallback for older implementations: record minimal info in sync_logs
          await syncRepository.saveLog(
            {
              operationId: historyRecord.operationId,
              tableName: historyRecord.tableName,
              operation: historyRecord.operation,
              payload: historyRecord.payload,
              originNode: historyRecord.originNode,
              organizationId: actor.organizationId,
              tenantId: actor.tenantId ?? actor.tenant_id,
              applied: historyRecord.applied,
              conflictNote: historyRecord.conflictNote
            },
            executor
          );
        }
      }

      return {
        processed: results.length,
        results
      };
    },

    async registerDevice(device, executor) {
      return syncRepository.createDevice(device, executor);
    },

/**
 * Crée un nouvel enregistrement dans le module Sync.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Sync.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createConflict(conflict, executor) {
      return syncRepository.createConflict(conflict, executor);
    },

/**
 * Liste les enregistrements du module Sync.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Sync.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    async listConflicts(organizationId, tenantId, filters = {}, executor) {
      return syncRepository.listConflicts(organizationId, tenantId, filters, executor);
    },

/**
 * Liste les enregistrements du module Sync.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Sync.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    async listHistory(organizationId, tenantId, filters = {}, executor) {
      return syncRepository.listHistory(organizationId, tenantId, filters, executor);
    }
  };
}

module.exports = buildSyncService;
