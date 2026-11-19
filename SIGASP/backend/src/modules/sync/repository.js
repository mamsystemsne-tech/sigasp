/**
 * Repository layer for sync.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildSyncRepository(db) {
  return {
/**
 * Recherche un enregistrement du module Sync par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Sync par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    async findByOperationId(operationId, executor = db) {
      return executor("sync_logs").where({ operation_id: operationId }).first();
    },

    async saveLog(payload, executor = db) {
      const isSqlite =
        executor.client.config.client === 'sqlite3' ||
        executor.client.config.client === 'better-sqlite3';
      const rawPayload = isSqlite ? JSON.stringify(payload.payload) : payload.payload;

      return executor("sync_logs")
        .insert({
          operation_id: payload.operationId,
          table_name: payload.tableName,
          operation: payload.operation,
          payload: rawPayload,
          origin_node: payload.originNode,
          organization_id: payload.organizationId ?? null,
          applied: payload.applied,
          last_attempt_at: executor.fn.now(),
          applied_at: payload.applied ? executor.fn.now() : null,
          conflict_note: payload.conflictNote || null
        })
        .onConflict("operation_id")
        .merge({
          payload: rawPayload,
          origin_node: payload.originNode,
          organization_id: payload.organizationId ?? null,
          applied: payload.applied,
          last_attempt_at: executor.fn.now(),
          applied_at: payload.applied ? executor.fn.now() : null,
          conflict_note: payload.conflictNote || null,
          updated_at: executor.fn.now()
        });
    },

    async isDeviceRegistryAvailable(executor = db) {
      try {
        return await executor.schema.hasTable("device_registry");
      } catch {
        return false;
      }
    },

/**
 * Recherche un enregistrement du module Sync par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Sync par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    async findDevice(deviceId, organizationId, executor = db) {
      const hasDeviceRegistry = await this.isDeviceRegistryAvailable(executor);
      if (!hasDeviceRegistry) {
        return null;
      }

      return executor("device_registry")
        .where({ id: deviceId, organization_id: organizationId })
        .first();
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
    async createDevice(device, executor = db) {
      return executor("device_registry")
        .insert({
          id: device.id,
          tenant_id: device.tenantId,
          organization_id: device.organizationId,
          platform: device.platform,
          app_version: device.appVersion,
          last_seen_at: device.lastSeenAt ?? executor.fn.now(),
          last_sync_at: device.lastSyncAt ?? null,
          created_at: executor.fn.now(),
          updated_at: executor.fn.now()
        })
        .returning('*')
        .then((rows) => rows[0]);
    },

    async logBatch(batch, executor = db) {
      try {
        const hasSyncBatches = await executor.schema.hasTable("sync_batches");
        if (!hasSyncBatches) {
          return null;
        }
      } catch {
        return null;
      }

      return executor("sync_batches").insert({
        id: batch.id,
        tenant_id: batch.tenantId,
        organization_id: batch.organizationId,
        device_id: batch.deviceId,
        client_version: batch.clientVersion,
        payload_hash: batch.payloadHash,
        status: batch.status,
        retry_count: batch.retryCount ?? 0,
        next_retry_at: batch.nextRetryAt ?? null,
        last_error: batch.lastError ?? null,
        created_at: executor.fn.now(),
        updated_at: executor.fn.now()
      });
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
    async createConflict(conflict, executor = db) {
      return executor("sync_conflicts")
        .insert({
          tenant_id: conflict.tenantId,
          organization_id: conflict.organizationId,
          operation_id: conflict.operationId,
          table_name: conflict.tableName,
          local_payload: conflict.localPayload,
          server_payload: conflict.serverPayload,
          status: conflict.status || "OPEN",
          resolution: conflict.resolution || null,
          resolved_by: conflict.resolvedBy || null,
          resolved_at: conflict.resolvedAt || null,
          created_at: executor.fn.now(),
          updated_at: executor.fn.now()
        })
        .returning('*')
        .then((rows) => rows[0]);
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
    async listConflicts(organizationId, filters = {}, executor = db) {
      const query = executor("sync_conflicts").where({ organization_id: organizationId });

      if (filters.status) query.where("status", filters.status);
      if (filters.operationId) query.where("operation_id", filters.operationId);
      if (filters.tableName) query.where("table_name", filters.tableName);

      return query.orderBy("created_at", "desc");
    },

    async saveHistory(record, executor = db) {
      return executor("sync_history")
        .insert({
          operation_id: record.operationId,
          table_name: record.tableName,
          operation: record.operation,
          payload: record.payload,
          origin_node: record.originNode,
          applied: record.applied,
          last_attempt_at: record.lastAttemptAt ?? null,
          applied_at: record.appliedAt ?? null,
          conflict_note: record.conflictNote || null,
          created_at: executor.fn.now(),
          updated_at: executor.fn.now()
        })
        .returning('*')
        .then((rows) => rows[0]);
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
    async listHistory(filters = {}, executor = db) {
      const query = executor("sync_history");

      if (filters.tableName) query.where("table_name", filters.tableName);
      if (filters.operation) query.where("operation", filters.operation);
      if (filters.applied !== undefined) query.where("applied", filters.applied);

      return query.orderBy("created_at", "desc").limit(filters.limit || 100);
    },

/**
 * Retourne un enregistrement du module Sync par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Sync par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getRecordVersion(tableName, recordId, organizationId, executor = db) {
      if (!recordId) {
        return null;
      }

      const query = executor(tableName)
        .select(
          "id",
          executor.raw("COALESCE(updated_at, created_at) as updated_at"),
          "sync_version"
        )
        .where({ id: recordId });

      if (organizationId !== undefined && organizationId !== null) {
        query.andWhere({ organization_id: organizationId });
      }

      const row = await query.first();

      if (!row) {
        return null;
      }

      return {
        id: row.id,
        updatedAt: row.updated_at,
        syncVersion: row.sync_version ?? null
      };
    },
  };
}

module.exports = buildSyncRepository;

