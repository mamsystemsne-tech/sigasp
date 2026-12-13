require('reflect-metadata');
const knexFactory = require('knex');
const { randomUUID } = require('node:crypto');
const migrationConfig = require('../knexfile');
const { createKnexEnvironments, parseEnvironment } = require('../src/config/environment');
const { TransactionService } = require('../src/database/transaction.service');
const { OfflineRepository } = require('../src/modules/offline/offline.repository');
const { OfflineService } = require('../src/modules/offline/offline.service');
const { FinanceRepository } = require('../src/modules/finance/finance.repository');
const { FinanceService } = require('../src/modules/finance/finance.service');
const { ProcurementRepository } = require('../src/modules/procurement/procurement.repository');
const { ProcurementService } = require('../src/modules/procurement/procurement.service');
const { StockRepository } = require('../src/modules/stock/stock.repository');
const { StockService } = require('../src/modules/stock/stock.service');
const { WorkflowRepository } = require('../src/modules/workflow/workflow.repository');
const { WorkflowService } = require('../src/modules/workflow/workflow.service');

const enabled = process.env.RUN_PG_INTEGRATION === 'true';

describe.skipIf(!enabled)('PostgreSQL Offline synchronization integration', () => {
  let migrationDb;
  let runtimeDb;
  let tenantId;
  let actor;
  let offlineService;
  let stockService;

  beforeAll(async () => {
    migrationDb = knexFactory(migrationConfig.test);
    const env = parseEnvironment(process.env);
    runtimeDb = knexFactory(createKnexEnvironments(env, 'runtime').test);
    await migrationDb.migrate.latest();
    const transactionService = new TransactionService(runtimeDb);
    const workflowService = new WorkflowService(
      new WorkflowRepository(runtimeDb),
      transactionService,
    );
    stockService = new StockService(new StockRepository(runtimeDb), transactionService);
    const procurementService = new ProcurementService(
      new ProcurementRepository(runtimeDb),
      transactionService,
      workflowService,
      stockService,
    );
    const financeService = new FinanceService(
      new FinanceRepository(runtimeDb),
      transactionService,
    );
    offlineService = new OfflineService(
      new OfflineRepository(runtimeDb),
      transactionService,
      stockService,
      procurementService,
      financeService,
    );

    const [tenant] = await migrationDb('tenants')
      .insert({ code: `OFFLINE-${randomUUID()}`, name: 'Offline integration test' })
      .returning(['id']);
    tenantId = tenant.id;
    const [user] = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      const users = await trx('users')
        .insert({
          tenant_id: tenantId,
          email: `offline-admin-${randomUUID()}@example.test`,
          password_hash: 'integration-only',
          display_name: 'Offline Administrator',
        })
        .returning(['id']);
      await trx('user_roles').insert({
        tenant_id: tenantId,
        user_id: users[0].id,
        role_code: 'ORG_ADMIN',
        assigned_by: users[0].id,
      });
      return users;
    });
    actor = {
      id: user.id,
      tenantId,
      roles: ['ORG_ADMIN'],
      permissions: [
        'offline:sync',
        'offline:devices:manage',
        'stock:create',
        'procurement:requests:create',
        'finance:payments:create',
      ],
    };
  });

  afterAll(async () => {
    if (runtimeDb) await runtimeDb.destroy();
    if (migrationDb) await migrationDb.destroy();
  });

  it('replays authorized commands in order, rejects stale batches, and acknowledges outbox results', async () => {
    const product = await stockService.createProduct(tenantId, actor.id, {
      sku: `OFF-${randomUUID()}`,
      name: 'Offline stock item',
      unit: 'unit',
    });
    const device = {
      deviceId: randomUUID(),
      name: 'Test tablet',
      platform: 'android',
      clientVersion: '1.0.0',
    };
    const registered = await offlineService.registerDevice(tenantId, actor, device);
    expect((await offlineService.registerDevice(tenantId, actor, device)).id)
      .toBe(registered.id);
    const listedDevice = (await offlineService.listDevices(tenantId, actor))
      .find((item) => item.id === device.deviceId);
    expect(listedDevice).toMatchObject({
      lastClientSequence: '0',
      lastReservedSequence: '0',
    });

    const batch = {
      batchId: randomUUID(),
      deviceId: device.deviceId,
      clientVersion: '1.0.0',
      operations: [
        {
          operationId: randomUUID(),
          sequence: 1,
          commandType: 'stock.movement.record',
          payload: {
            productId: product.id,
            operation: 'IN',
            quantity: 5,
            reason: 'Offline delivery',
          },
        },
        {
          operationId: randomUUID(),
          sequence: 2,
          commandType: 'stock.movement.record',
          payload: {
            productId: product.id,
            operation: 'OUT',
            quantity: 2,
            reason: 'Offline issue',
          },
        },
      ],
    };
    const response = await offlineService.processBatch(tenantId, actor, batch);
    expect(response.status).toBe('completed');
    expect(response.results.map((result) => result.status)).toEqual(['applied', 'applied']);
    const replay = await offlineService.processBatch(tenantId, actor, batch);
    expect(replay).toMatchObject({
      batchId: batch.batchId,
      status: 'completed',
      results: [
        { operationId: batch.operations[0].operationId, status: 'applied' },
        { operationId: batch.operations[1].operationId, status: 'applied' },
      ],
    });
    const [otherTenant] = await migrationDb('tenants')
      .insert({ code: `OFFLINE-OTHER-${randomUUID()}`, name: 'Other Offline tenant' })
      .returning(['id']);
    const invisibleBatchCount = await runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [otherTenant.id]);
      const row = await trx('offline_sync_batches')
        .where({ tenant_id: tenantId, id: batch.batchId })
        .count({ total: 'id' })
        .first();
      return Number(row.total);
    });
    expect(invisibleBatchCount).toBe(0);

    const balance = await runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      const row = await trx('stock_entries')
        .where({ tenant_id: tenantId, product_id: product.id })
        .sum({
          balance: trx.raw("CASE WHEN operation = 'IN' THEN quantity ELSE -quantity END"),
        })
        .first();
      return Number(row.balance);
    });
    expect(balance).toBe(3);

    await expect(offlineService.processBatch(tenantId, actor, {
      ...batch,
      operations: batch.operations.map((operation, index) => (
        index === 0
          ? { ...operation, payload: { ...operation.payload, quantity: 6 } }
          : operation
      )),
    })).rejects.toMatchObject({ response: { code: 'OFFLINE_BATCH_ID_REUSED' } });
    await expect(offlineService.processBatch(tenantId, actor, {
      batchId: randomUUID(),
      deviceId: device.deviceId,
      clientVersion: '1.0.0',
      operations: [{
        operationId: randomUUID(),
        sequence: 4,
        commandType: 'stock.movement.record',
        payload: {
          productId: product.id,
          operation: 'IN',
          quantity: 1,
          reason: 'Gap must not apply',
        },
      }],
    })).rejects.toMatchObject({
      response: { code: 'OFFLINE_SEQUENCE_OUT_OF_ORDER' },
    });

    const outbox = await offlineService.listOutbox(tenantId, actor, {
      deviceId: device.deviceId,
      after: 0,
      pageSize: 10,
    });
    expect(outbox.items).toHaveLength(2);
    expect(outbox.items.map((item) => item.payload.status)).toEqual(['applied', 'applied']);
    expect(outbox.items[0].payload.result).toEqual({
      entityId: expect.any(String),
    });
    expect(await offlineService.acknowledgeOutbox(tenantId, actor, {
      deviceId: device.deviceId,
      through: Number(outbox.items[0].id),
    })).toEqual({ acknowledged: 1 });
    expect((await offlineService.listOutbox(tenantId, actor, {
      deviceId: device.deviceId,
      after: 0,
      pageSize: 10,
    })).items).toHaveLength(1);

    await offlineService.revokeDevice(tenantId, actor, device.deviceId);
    await expect(offlineService.processBatch(tenantId, actor, {
      batchId: randomUUID(),
      deviceId: device.deviceId,
      clientVersion: '1.0.0',
      operations: [{
        operationId: randomUUID(),
        sequence: 3,
        commandType: 'stock.movement.record',
        payload: {
          productId: product.id,
          operation: 'IN',
          quantity: 1,
          reason: 'Revoked device must not apply',
        },
      }],
    })).rejects.toMatchObject({ response: { code: 'OFFLINE_DEVICE_REVOKED' } });
  });

  it('requires the domain permission for every command in a batch', async () => {
    const batch = {
      batchId: randomUUID(),
      deviceId: randomUUID(),
      clientVersion: '1.0.0',
      operations: [{
        operationId: randomUUID(),
        sequence: 1,
        commandType: 'finance.payment.create',
        payload: {},
      }],
    };
    await expect(offlineService.processBatch(tenantId, {
      ...actor,
      permissions: ['offline:sync'],
    }, batch)).rejects.toMatchObject({
      response: { code: 'INSUFFICIENT_PERMISSION' },
    });
  });
});
