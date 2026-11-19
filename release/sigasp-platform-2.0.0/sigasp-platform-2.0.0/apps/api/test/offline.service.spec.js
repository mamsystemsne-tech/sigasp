const { ForbiddenException } = require('@nestjs/common');
const { OfflineService } = require('../src/modules/offline/offline.service');

const tenantId = 'c3d48f48-9846-4aeb-8e43-0d3578f63d8b';
const batchId = '5b3fc2c0-59db-46b0-b254-335590f6b1a3';
const deviceId = '8a14642b-9ba7-4e31-bf6c-0a61c88dce19';
const operationId = 'e0e5d36a-17c4-476b-8bb4-976a831c80b0';

function createService() {
  const offlineRepository = {
    findDevice: vi.fn(),
    recordAudit: vi.fn(),
  };
  const transactionService = { runForTenant: vi.fn() };
  return {
    offlineRepository,
    service: new OfflineService(
      offlineRepository,
      transactionService,
      {},
      {},
      {},
    ),
  };
}

describe('offline synchronization', () => {
  it('normalizes domain idempotency keys and hashes object properties deterministically', () => {
    const { service } = createService();
    const first = service.normalizeBatch({
      batchId,
      deviceId,
      clientVersion: '1.0',
      operations: [{
        operationId,
        sequence: 1,
        commandType: 'stock.movement.record',
        payload: { reason: 'arrival', operation: 'IN' },
      }],
    });
    const replay = service.normalizeBatch({
      batchId,
      deviceId,
      clientVersion: '1.0',
      operations: [{
        operationId,
        sequence: 1,
        commandType: 'stock.movement.record',
        payload: { operation: 'IN', reason: 'arrival' },
      }],
    });

    expect(first.payloadHash).toBe(replay.payloadHash);
    expect(first.operations[0].payload.idempotencyKey).toBe(operationId);
  });

  it('rejects a client idempotency key that differs from its stable operation id', () => {
    const { service } = createService();
    try {
      service.normalizeBatch({
        batchId,
        deviceId,
        clientVersion: '1.0',
        operations: [{
          operationId,
          sequence: 1,
          commandType: 'stock.movement.record',
          payload: { idempotencyKey: 'different-operation' },
        }],
      });
      throw new Error('Expected the mismatched key to be rejected');
    } catch (error) {
      expect(error).toMatchObject({
        response: { code: 'OFFLINE_OPERATION_IDEMPOTENCY_MISMATCH' },
      });
    }
  });

  it('checks both sync and domain permissions before starting database work', async () => {
    const { service, offlineRepository } = createService();
    const actor = {
      id: 'a90d94da-2f1e-49cc-ae8a-b8d01a5a9643',
      permissions: ['offline:sync'],
      roles: ['STOCK_MANAGER'],
    };

    await expect(service.processBatch(tenantId, actor, {
      batchId,
      deviceId,
      clientVersion: '1.0',
      operations: [{
        operationId,
        sequence: 1,
        commandType: 'stock.movement.record',
        payload: {},
      }],
    })).rejects.toBeInstanceOf(ForbiddenException);
    expect(offlineRepository.findDevice).not.toHaveBeenCalled();
  });
});
