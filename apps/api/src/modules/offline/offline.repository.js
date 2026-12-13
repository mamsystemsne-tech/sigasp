'use strict';

const { Inject, Injectable } = require('@nestjs/common');
const { KNEX } = require('../../database/database.constants');

class OfflineRepository {
  constructor(db) {
    this.db = db;
  }

  async findDevice(tenantId, deviceId, trx, { lock = false } = {}) {
    const query = trx('offline_devices')
      .select(
        'id',
        'tenant_id as tenantId',
        'user_id as userId',
        'name',
        'platform',
        'client_version as clientVersion',
        'last_client_sequence as lastClientSequence',
        'last_reserved_sequence as lastReservedSequence',
        'created_by as createdBy',
        'created_at as createdAt',
        'last_seen_at as lastSeenAt',
        'revoked_at as revokedAt',
      )
      .where({ tenant_id: tenantId, id: deviceId });
    if (lock) query.forUpdate();
    return query.first();
  }

  async createDevice(device, trx) {
    const [created] = await trx('offline_devices')
      .insert({
        id: device.deviceId,
        tenant_id: device.tenantId,
        user_id: device.userId,
        name: device.name,
        platform: device.platform,
        client_version: device.clientVersion,
        created_by: device.createdBy,
      })
      .onConflict(['tenant_id', 'id'])
      .ignore()
      .returning(['id']);
    if (!created) return null;
    return this.findDevice(device.tenantId, created.id, trx);
  }

  listDevices(tenantId, trx) {
    return trx('offline_devices')
      .select(
        'id',
        'user_id as userId',
        'name',
        'platform',
        'client_version as clientVersion',
        'last_client_sequence as lastClientSequence',
        'last_reserved_sequence as lastReservedSequence',
        'last_seen_at as lastSeenAt',
        'revoked_at as revokedAt',
        'created_at as createdAt',
      )
      .where({ tenant_id: tenantId })
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc');
  }

  async revokeDevice(tenantId, deviceId, trx) {
    const [revoked] = await trx('offline_devices')
      .where({ tenant_id: tenantId, id: deviceId })
      .whereNull('revoked_at')
      .update({ revoked_at: trx.fn.now() })
      .returning(['id']);
    if (!revoked) return this.findDevice(tenantId, deviceId, trx);
    return this.findDevice(tenantId, revoked.id, trx);
  }

  findBatch(tenantId, batchId, trx, { lock = false } = {}) {
    const query = trx('offline_sync_batches')
      .select(
        'id',
        'device_id as deviceId',
        'actor_user_id as actorUserId',
        'client_version as clientVersion',
        'payload_hash as payloadHash',
        'operation_count as operationCount',
        'status',
        'response',
        'created_at as createdAt',
        'completed_at as completedAt',
      )
      .where({ tenant_id: tenantId, id: batchId });
    if (lock) query.forUpdate();
    return query.first();
  }

  async createBatch(batch, trx) {
    await trx('offline_sync_batches').insert({
      id: batch.batchId,
      tenant_id: batch.tenantId,
      device_id: batch.deviceId,
      actor_user_id: batch.actorUserId,
      client_version: batch.clientVersion,
      payload_hash: batch.payloadHash,
      operation_count: batch.operationCount,
    });
    return this.findBatch(batch.tenantId, batch.batchId, trx);
  }

  async completeBatch(tenantId, batchId, response, trx) {
    const [completed] = await trx('offline_sync_batches')
      .where({ tenant_id: tenantId, id: batchId, status: 'processing' })
      .update({
        status: 'completed',
        response: JSON.stringify(response),
        completed_at: trx.fn.now(),
      })
      .returning(['id']);
    if (!completed) return this.findBatch(tenantId, batchId, trx);
    return this.findBatch(tenantId, completed.id, trx);
  }

  findOperation(tenantId, operationId, trx, { lock = false } = {}) {
    const query = trx('offline_sync_operations')
      .select(
        'id',
        'device_id as deviceId',
        'batch_id as batchId',
        'actor_user_id as actorUserId',
        'operation_id as operationId',
        'sequence',
        'command_type as commandType',
        'payload_hash as payloadHash',
        'payload',
        'status',
        'result',
        'error_code as errorCode',
        'claim_token as claimToken',
        'lease_expires_at as leaseExpiresAt',
        'created_at as createdAt',
        'processed_at as processedAt',
      )
      .where({ tenant_id: tenantId, operation_id: operationId });
    if (lock) query.forUpdate();
    return query.first();
  }

  async createOperation(operation, trx) {
    const [created] = await trx('offline_sync_operations')
      .insert({
        id: operation.id,
        tenant_id: operation.tenantId,
        device_id: operation.deviceId,
        batch_id: operation.batchId,
        actor_user_id: operation.actorUserId,
        operation_id: operation.operationId,
        sequence: operation.sequence,
        command_type: operation.commandType,
        payload_hash: operation.payloadHash,
        payload: JSON.stringify(operation.payload),
      })
      .returning(['id']);
    return this.findOperationByRowId(operation.tenantId, created.id, trx);
  }

  findOperationByRowId(tenantId, id, trx) {
    return trx('offline_sync_operations')
      .select(
        'id',
        'device_id as deviceId',
        'batch_id as batchId',
        'actor_user_id as actorUserId',
        'operation_id as operationId',
        'sequence',
        'command_type as commandType',
        'payload_hash as payloadHash',
        'payload',
        'status',
        'result',
        'error_code as errorCode',
        'claim_token as claimToken',
        'lease_expires_at as leaseExpiresAt',
        'created_at as createdAt',
        'processed_at as processedAt',
      )
      .where({ tenant_id: tenantId, id })
      .first();
  }

  listOperations(tenantId, batchId, trx) {
    return trx('offline_sync_operations')
      .select(
        'id',
        'device_id as deviceId',
        'batch_id as batchId',
        'actor_user_id as actorUserId',
        'operation_id as operationId',
        'sequence',
        'command_type as commandType',
        'payload_hash as payloadHash',
        'payload',
        'status',
        'result',
        'error_code as errorCode',
        'claim_token as claimToken',
        'lease_expires_at as leaseExpiresAt',
        'created_at as createdAt',
        'processed_at as processedAt',
      )
      .where({ tenant_id: tenantId, batch_id: batchId })
      .orderBy('sequence');
  }

  reserveSequence(tenantId, deviceId, expectedReservedSequence, newReservedSequence, trx) {
    return trx('offline_devices')
      .where({
        tenant_id: tenantId,
        id: deviceId,
        last_reserved_sequence: expectedReservedSequence,
      })
      .update({ last_reserved_sequence: newReservedSequence })
      .returning(['id']);
  }

  async claimOperation(tenantId, operationId, claimToken, trx) {
    const operation = await this.findOperation(tenantId, operationId, trx, { lock: true });
    if (!operation) return { state: 'missing' };
    if (['applied', 'conflict', 'failed'].includes(operation.status)) {
      return { state: 'complete', operation };
    }

    const device = await this.findDevice(tenantId, operation.deviceId, trx, { lock: true });
    if (!device || device.revokedAt) return { state: 'revoked', operation };
    if (Number(device.lastClientSequence) + 1 !== Number(operation.sequence)) {
      return { state: 'waiting', operation };
    }
    if (operation.status === 'processing' && operation.leaseExpiresAt
      && new Date(operation.leaseExpiresAt).getTime() > Date.now()) {
      return { state: 'busy', operation };
    }

    await trx('offline_sync_operations')
      .where({ tenant_id: tenantId, id: operation.id })
      .update({
        status: 'processing',
        claim_token: claimToken,
        lease_expires_at: trx.raw("now() + interval '2 minutes'"),
      });
    return {
      state: 'claimed',
      operation: { ...operation, status: 'processing', claimToken },
    };
  }

  async finalizeOperation(tenantId, operationId, claimToken, outcome, trx) {
    const operation = await this.findOperation(tenantId, operationId, trx, { lock: true });
    if (!operation) return null;
    if (['applied', 'conflict', 'failed'].includes(operation.status)) return operation;
    if (operation.claimToken !== claimToken) return null;

    const device = await this.findDevice(tenantId, operation.deviceId, trx, { lock: true });
    if (!device || Number(device.lastClientSequence) + 1 !== Number(operation.sequence)) {
      return null;
    }
    const [finalized] = await trx('offline_sync_operations')
      .where({ tenant_id: tenantId, id: operation.id, claim_token: claimToken })
      .update({
        status: outcome.status,
        result: JSON.stringify(outcome.result),
        error_code: outcome.errorCode || null,
        claim_token: null,
        lease_expires_at: null,
        processed_at: trx.fn.now(),
      })
      .returning(['id']);
    if (!finalized) return null;

    await trx('offline_devices')
      .where({ tenant_id: tenantId, id: operation.deviceId })
      .update({
        last_client_sequence: operation.sequence,
        last_seen_at: trx.fn.now(),
      });
    await trx('offline_sync_outbox')
      .insert({
        tenant_id: tenantId,
        device_id: operation.deviceId,
        operation_id: operation.operationId,
        event_type: 'offline.operation.result',
        payload: JSON.stringify({
          operationId: operation.operationId,
          sequence: Number(operation.sequence),
          commandType: operation.commandType,
          status: outcome.status,
          result: outcome.status === 'applied'
            ? { entityId: outcome.result.value && outcome.result.value.id }
            : outcome.result,
        }),
      })
      .onConflict(['tenant_id', 'device_id', 'operation_id'])
      .ignore();
    await trx('audit_logs').insert({
      tenant_id: tenantId,
      actor_user_id: operation.actorUserId,
      action: `offline.sync.${outcome.status}`,
      entity_type: 'offline_sync_operation',
      entity_id: operation.id,
      metadata: JSON.stringify({
        deviceId: operation.deviceId,
        sequence: Number(operation.sequence),
        commandType: operation.commandType,
        payloadHash: operation.payloadHash,
        errorCode: outcome.errorCode || null,
      }),
    });
    return this.findOperation(tenantId, operationId, trx);
  }

  async listOutbox(tenantId, deviceId, after, pageSize, trx) {
    const events = await trx('offline_sync_outbox')
      .select(
        'id',
        'operation_id as operationId',
        'event_type as eventType',
        'payload',
        'created_at as createdAt',
      )
      .where({ tenant_id: tenantId, device_id: deviceId })
      .whereNull('acknowledged_at')
      .andWhere('id', '>', after)
      .orderBy('id')
      .limit(pageSize);
    return events;
  }

  async acknowledgeOutbox(tenantId, deviceId, through, trx) {
    const acknowledged = await trx('offline_sync_outbox')
      .where({ tenant_id: tenantId, device_id: deviceId })
      .whereNull('acknowledged_at')
      .andWhere('id', '<=', through)
      .update({ acknowledged_at: trx.fn.now() })
      .returning(['id']);
    return { acknowledged: acknowledged.length };
  }

  recordAudit(tenantId, actorUserId, action, entityId, metadata, trx) {
    return trx('audit_logs').insert({
      tenant_id: tenantId,
      actor_user_id: actorUserId,
      action,
      entity_type: 'offline_device',
      entity_id: entityId,
      metadata: JSON.stringify(metadata),
    });
  }
}

Inject(KNEX)(OfflineRepository, undefined, 0);
Injectable()(OfflineRepository);

module.exports = { OfflineRepository };
