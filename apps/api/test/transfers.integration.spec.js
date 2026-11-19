require('reflect-metadata');
const knexFactory = require('knex');
const { randomUUID } = require('node:crypto');
const migrationConfig = require('../knexfile');
const { createKnexEnvironments, parseEnvironment } = require('../src/config/environment');
const { TransactionService } = require('../src/database/transaction.service');
const { StockRepository } = require('../src/modules/stock/stock.repository');
const { StockService } = require('../src/modules/stock/stock.service');
const { TransfersRepository } = require('../src/modules/transfers/transfers.repository');
const { TransfersService } = require('../src/modules/transfers/transfers.service');
const { WorkflowRepository } = require('../src/modules/workflow/workflow.repository');
const { WorkflowService } = require('../src/modules/workflow/workflow.service');
const enabled = process.env.RUN_PG_INTEGRATION === 'true';

describe.skipIf(!enabled)('PostgreSQL stock transfer integration', () => {
  let migrationDb;
  let runtimeDb;
  let stockService;
  let transfersService;
  let tenantId;
  let warehouseId;
  let sourceLocationId;
  let destinationLocationId;
  let otherWarehouseId;
  let otherWarehouseLocationId;
  let productId;
  let secondProductId;
  let actorUserId;
  let approverUserId;

  beforeAll(async () => {
    migrationDb = knexFactory(migrationConfig.test);
    const env = parseEnvironment(process.env);
    runtimeDb = knexFactory(createKnexEnvironments(env, 'runtime').test);
    await migrationDb.migrate.latest();
    const transactionService = new TransactionService(runtimeDb);
    const stockRepository = new StockRepository(runtimeDb);
    const workflowService = new WorkflowService(
      new WorkflowRepository(runtimeDb),
      transactionService,
    );
    stockService = new StockService(stockRepository, transactionService);
    transfersService = new TransfersService(
      new TransfersRepository(runtimeDb),
      stockRepository,
      transactionService,
      workflowService,
    );

    const [tenant] = await migrationDb('tenants')
      .insert({ code: `TRANSFER-TEST-${randomUUID()}`, name: 'Transfer integration test' })
      .returning(['id']);
    tenantId = tenant.id;
    const warehouse = await stockService.createWarehouse(tenantId, null, {
      code: 'MAIN',
      name: 'Dépôt principal',
    });
    warehouseId = warehouse.id;
    const source = await stockService.createLocation(tenantId, null, {
      warehouseId,
      code: 'SOURCE',
      name: 'Emplacement source',
    });
    sourceLocationId = source.id;
    const destination = await stockService.createLocation(tenantId, null, {
      warehouseId,
      code: 'DESTINATION',
      name: 'Emplacement destination',
    });
    destinationLocationId = destination.id;
    const otherWarehouse = await stockService.createWarehouse(tenantId, null, {
      code: 'OTHER',
      name: 'Autre dépôt',
    });
    otherWarehouseId = otherWarehouse.id;
    const otherLocation = await stockService.createLocation(tenantId, null, {
      warehouseId: otherWarehouseId,
      code: 'OTHER-A',
      name: 'Autre emplacement',
    });
    otherWarehouseLocationId = otherLocation.id;

    const product = await stockService.createProduct(tenantId, null, {
      sku: 'TRANSFER-001',
      name: 'Produit transférable',
    });
    productId = product.id;
    const secondProduct = await stockService.createProduct(tenantId, null, {
      sku: 'TRANSFER-002',
      name: 'Second produit',
    });
    secondProductId = secondProduct.id;

    const users = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      const [requester] = await trx('users')
        .insert({
          tenant_id: tenantId,
          email: `transfer-requester-${randomUUID()}@example.test`,
          password_hash: 'integration-only',
          display_name: 'Transfer Requester',
        })
        .returning(['id']);
      const [approver] = await trx('users')
        .insert({
          tenant_id: tenantId,
          email: `transfer-approver-${randomUUID()}@example.test`,
          password_hash: 'integration-only',
          display_name: 'Transfer Approver',
        })
        .returning(['id']);
      await trx('user_roles').insert({
        tenant_id: tenantId,
        user_id: approver.id,
        role_code: 'WORKFLOW_MANAGER',
        assigned_by: requester.id,
      });
      return { requesterId: requester.id, approverId: approver.id };
    });
    actorUserId = users.requesterId;
    approverUserId = users.approverId;
  });

  afterAll(async () => {
    if (runtimeDb) await runtimeDb.destroy();
    if (migrationDb) await migrationDb.destroy();
  });

  function transferPayload(overrides = {}) {
    return {
      sourceLocationId,
      destinationLocationId,
      reason: 'Réapprovisionnement interne',
      idempotencyKey: randomUUID(),
      lines: [{ productId, quantity: 3 }],
      ...overrides,
    };
  }

  async function countLedgerEntries(product) {
    return runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      const result = await trx('stock_entries')
        .where({ tenant_id: tenantId, product_id: product })
        .count({ total: 'id' })
        .first();
      return Number(result.total);
    });
  }

  it('creates idempotently and executes both ledger entries atomically under concurrency', async () => {
    await stockService.recordMovement(tenantId, actorUserId, {
      productId,
      locationId: sourceLocationId,
      operation: 'IN',
      quantity: 10,
      reason: 'Réception initiale',
      idempotencyKey: randomUUID(),
    });
    const request = transferPayload();
    const created = await transfersService.createTransfer(
      tenantId,
      actorUserId,
      request,
      'transfer-create-request',
    );
    const replay = await transfersService.createTransfer(
      tenantId,
      actorUserId,
      request,
      'transfer-replay-request',
    );
    expect(replay.id).toBe(created.id);
    expect(created.status).toBe('pending');
    expect(created.lines).toHaveLength(1);

    await expect(transfersService.createTransfer(tenantId, actorUserId, {
      ...request,
      reason: 'Payload différent',
    })).rejects.toMatchObject({ response: { code: 'IDEMPOTENCY_KEY_REUSED' } });

    const executions = await Promise.all([
      transfersService.executeTransfer(tenantId, actorUserId, created.id, 'transfer-execute-request'),
      transfersService.executeTransfer(tenantId, actorUserId, created.id, 'transfer-execute-request'),
    ]);
    expect(executions.map((transfer) => transfer.status)).toEqual(['completed', 'completed']);
    expect(await stockService.getCurrentStock(tenantId, productId, sourceLocationId)).toBe(7);
    expect(await stockService.getCurrentStock(
      tenantId,
      productId,
      destinationLocationId,
    )).toBe(3);
    expect(await countLedgerEntries(productId)).toBe(3);

    const auditRows = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('audit_logs')
        .where({ tenant_id: tenantId, entity_id: created.id })
        .whereIn('action', ['stock.transfer.created', 'stock.transfer.completed'])
        .select('action', 'metadata');
    });
    expect(auditRows.map((row) => row.action).sort()).toEqual([
      'stock.transfer.completed',
      'stock.transfer.created',
    ]);
    expect(auditRows.find((row) => row.action === 'stock.transfer.created').metadata)
      .toMatchObject({
        fromStatus: null,
        toStatus: 'pending',
        requestId: 'transfer-create-request',
      });
    expect(auditRows.find((row) => row.action === 'stock.transfer.completed').metadata)
      .toMatchObject({
        fromStatus: 'pending',
        toStatus: 'completed',
        requestId: 'transfer-execute-request',
      });
    const movementAuditRows = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('audit_logs')
        .where({ tenant_id: tenantId, action: 'stock.transfer.movement.recorded' })
        .whereRaw("metadata ->> 'transferId' = ?", [created.id])
        .select('metadata');
    });
    expect(movementAuditRows).toHaveLength(2);
    expect(movementAuditRows.map((row) => row.metadata.direction).sort())
      .toEqual(['destination', 'source']);
    expect(movementAuditRows.every(
      (row) => row.metadata.requestId === 'transfer-execute-request',
    )).toBe(true);
  });

  it('rolls back every ledger side if any line is short and keeps the transfer pending', async () => {
    await stockService.recordMovement(tenantId, actorUserId, {
      productId,
      locationId: sourceLocationId,
      operation: 'IN',
      quantity: 5,
      reason: 'Stock de test',
      idempotencyKey: randomUUID(),
    });
    await stockService.recordMovement(tenantId, actorUserId, {
      productId: secondProductId,
      locationId: sourceLocationId,
      operation: 'IN',
      quantity: 2,
      reason: 'Stock de test',
      idempotencyKey: randomUUID(),
    });
    const transfer = await transfersService.createTransfer(tenantId, actorUserId, transferPayload({
      lines: [
        { productId, quantity: 1 },
        { productId: secondProductId, quantity: 3 },
      ],
    }));
    const ledgerCountBefore = await countLedgerEntries(productId)
      + await countLedgerEntries(secondProductId);

    await expect(transfersService.executeTransfer(tenantId, actorUserId, transfer.id))
      .rejects.toMatchObject({ response: { code: 'INSUFFICIENT_STOCK' } });

    expect(await transfersService.getTransfer(tenantId, transfer.id)).toMatchObject({
      status: 'pending',
    });
    expect(await countLedgerEntries(productId) + await countLedgerEntries(secondProductId))
      .toBe(ledgerCountBefore);
    expect(await stockService.getCurrentStock(tenantId, productId, destinationLocationId)).toBe(3);
    expect(await stockService.getCurrentStock(
      tenantId,
      secondProductId,
      destinationLocationId,
    )).toBe(0);
  });

  it('cancels pending transfers, executes cross-warehouse transfers, and rejects cross-tenant access', async () => {
    const pending = await transfersService.createTransfer(
      tenantId,
      actorUserId,
      transferPayload(),
      'cancel-create-request',
    );
    const cancelled = await transfersService.cancelTransfer(
      tenantId,
      actorUserId,
      pending.id,
      'cancel-action-request',
    );
    expect(cancelled.status).toBe('cancelled');
    await expect(transfersService.cancelTransfer(
      tenantId,
      actorUserId,
      pending.id,
      'cancel-replay-request',
    ))
      .resolves.toMatchObject({ status: 'cancelled' });
    await expect(transfersService.executeTransfer(tenantId, actorUserId, pending.id))
      .rejects.toMatchObject({ response: { code: 'TRANSFER_NOT_PENDING' } });
    const cancelAuditRows = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('audit_logs')
        .where({
          tenant_id: tenantId,
          entity_id: pending.id,
          action: 'stock.transfer.cancelled',
        })
        .select('metadata');
    });
    expect(cancelAuditRows).toHaveLength(1);
    expect(cancelAuditRows[0].metadata).toMatchObject({
      fromStatus: 'pending',
      toStatus: 'cancelled',
      reason: 'cancelled_before_execution',
      requestId: 'cancel-action-request',
    });

    await stockService.recordMovement(tenantId, actorUserId, {
      productId,
      locationId: sourceLocationId,
      operation: 'IN',
      quantity: 6,
      reason: 'Stock avant transfert inter-entrepôts',
      idempotencyKey: randomUUID(),
    });
    const sourceBefore = await stockService.getCurrentStock(
      tenantId,
      productId,
      sourceLocationId,
    );
    const destinationBefore = await stockService.getCurrentStock(
      tenantId,
      productId,
      otherWarehouseLocationId,
    );
    const crossWarehouseTransfer = await transfersService.createTransfer(
      tenantId,
      actorUserId,
      transferPayload({
        destinationLocationId: otherWarehouseLocationId,
        lines: [{ productId, quantity: 4 }],
      }),
    );
    expect(crossWarehouseTransfer).toMatchObject({
      warehouseId,
      destinationWarehouseId: otherWarehouseId,
    });
    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('stock_transfers')
        .where({ tenant_id: tenantId, id: crossWarehouseTransfer.id })
        .update({
          status: 'cancelled',
          destination_warehouse_id: warehouseId,
        });
    })).rejects.toThrow(/stock transfer destination warehouse is immutable/);
    await expect(transfersService.executeTransfer(
      tenantId,
      actorUserId,
      crossWarehouseTransfer.id,
    )).resolves.toMatchObject({ status: 'completed' });
    expect(await stockService.getCurrentStock(tenantId, productId, sourceLocationId))
      .toBe(sourceBefore - 4);
    expect(await stockService.getCurrentStock(tenantId, productId, otherWarehouseLocationId))
      .toBe(destinationBefore + 4);
    const transferAudit = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('audit_logs')
        .where({
          tenant_id: tenantId,
          entity_id: crossWarehouseTransfer.id,
          action: 'stock.transfer.completed',
        })
        .first(['metadata']);
    });
    expect(transferAudit.metadata).toMatchObject({
      sourceWarehouseId: warehouseId,
      destinationWarehouseId: otherWarehouseId,
      sourceLocationId,
      destinationLocationId: otherWarehouseLocationId,
    });
    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('stock_transfers').insert({
        tenant_id: tenantId,
        warehouse_id: warehouseId,
        destination_warehouse_id: warehouseId,
        source_location_id: sourceLocationId,
        destination_location_id: otherWarehouseLocationId,
        idempotency_key: randomUUID(),
        reason: 'Mismatched destination warehouse',
      });
    })).rejects.toThrow(/stock_transfers_destination_location_scope_fk/);

    const [otherTenant] = await migrationDb('tenants')
      .insert({ code: `TRANSFER-OTHER-${randomUUID()}`, name: 'Other transfer tenant' })
      .returning(['id']);
    await expect(transfersService.getTransfer(otherTenant.id, pending.id))
      .rejects.toMatchObject({ response: { code: 'TRANSFER_NOT_FOUND' } });

    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('stock_transfer_lines')
        .where({ tenant_id: tenantId, transfer_id: pending.id })
        .update({ quantity: 99 });
    })).rejects.toThrow(/stock_transfer_lines are immutable/);
    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('stock_transfers')
        .where({ tenant_id: tenantId, id: pending.id })
        .update({ status: 'completed' });
    })).rejects.toThrow(/invalid stock transfer state transition/);
    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('stock_transfers')
        .where({ tenant_id: tenantId, id: pending.id })
        .del();
    })).rejects.toThrow(/stock_transfers cannot be deleted/);
    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [otherTenant.id]);
      return trx('stock_transfers')
        .where({ tenant_id: tenantId, id: pending.id })
        .first();
    })).resolves.toBeUndefined();
    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('stock_transfers').insert({
        tenant_id: tenantId,
        warehouse_id: warehouseId,
        destination_warehouse_id: warehouseId,
        source_location_id: sourceLocationId,
        destination_location_id: destinationLocationId,
        idempotency_key: randomUUID(),
        reason: 'Missing line constraint test',
      });
    })).rejects.toThrow(/stock transfer must contain at least one line/);
  });

  it('gates execution on a role-authorized approval workflow when configured', async () => {
    const workflowService = new WorkflowService(
      new WorkflowRepository(runtimeDb),
      new TransactionService(runtimeDb),
    );
    const definition = await workflowService.createDefinition(tenantId, actorUserId, {
      code: `TRANSFER-APPROVAL-${randomUUID()}`,
      name: 'Approbation avant transfert',
      subjectType: 'stock_transfer',
      initialState: 'pending',
      transitions: [{
        fromState: 'pending',
        toState: 'approved',
        requiredPermission: 'workflow:approve',
        requiresDifferentActor: true,
      }],
    });
    const transfer = await transfersService.createTransfer(
      tenantId,
      actorUserId,
      transferPayload({
        approvalDefinitionId: definition.id,
        lines: [{ productId, quantity: 2 }],
      }),
      'transfer-approval-request',
    );
    expect(transfer.workflowInstances).toHaveLength(1);
    const approvalAudit = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('audit_logs')
        .where({
          tenant_id: tenantId,
          entity_id: transfer.id,
          action: 'stock.transfer.approval.requested',
        })
        .first(['metadata']);
    });
    expect(approvalAudit.metadata).toMatchObject({
      workflowInstanceId: transfer.workflowInstances[0].id,
      approvalDefinitionId: definition.id,
      requestId: 'transfer-approval-request',
    });
    await expect(transfersService.executeTransfer(tenantId, actorUserId, transfer.id))
      .rejects.toMatchObject({ response: { code: 'TRANSFER_APPROVAL_REQUIRED' } });

    await workflowService.transitionInstance(
      tenantId,
      approverUserId,
      transfer.workflowInstances[0].id,
      {
        toState: 'approved',
        reason: 'Transfert conforme',
        idempotencyKey: randomUUID(),
      },
    );
    await expect(transfersService.executeTransfer(tenantId, actorUserId, transfer.id))
      .resolves.toMatchObject({ status: 'completed' });
  });
});
