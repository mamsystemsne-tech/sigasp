const knexFactory = require('knex');
const { randomUUID } = require('node:crypto');
const migrationConfig = require('../knexfile');
const { createKnexEnvironments, parseEnvironment } = require('../src/config/environment');
const { TransactionService } = require('../src/database/transaction.service');
const { StockRepository } = require('../src/modules/stock/stock.repository');
const { StockService } = require('../src/modules/stock/stock.service');
const { LotsRepository } = require('../src/modules/lots/lots.repository');
const { LotsService } = require('../src/modules/lots/lots.service');
const { TransfersRepository } = require('../src/modules/transfers/transfers.repository');
const { TransfersService } = require('../src/modules/transfers/transfers.service');
const enabled = process.env.RUN_PG_INTEGRATION === 'true';

describe.skipIf(!enabled)('PostgreSQL lot traceability integration', () => {
  let migrationDb;
  let runtimeDb;
  let transactionService;
  let stockService;
  let lotsService;
  let transfersService;
  let tenantId;
  let otherTenantId;
  let warehouseId;
  let sourceLocationId;
  let destinationLocationId;
  let productId;
  let lotA;
  let lotB;

  beforeAll(async () => {
    migrationDb = knexFactory(migrationConfig.test);
    const env = parseEnvironment(process.env);
    runtimeDb = knexFactory(createKnexEnvironments(env, 'runtime').test);
    await migrationDb.migrate.latest();
    transactionService = new TransactionService(runtimeDb);
    const stockRepository = new StockRepository(runtimeDb);
    stockService = new StockService(stockRepository, transactionService);
    lotsService = new LotsService(new LotsRepository(runtimeDb), transactionService);
    transfersService = new TransfersService(
      new TransfersRepository(runtimeDb),
      stockRepository,
      transactionService,
      { findInstancesBySubjectInTransaction: async () => [] },
    );

    const [tenant] = await migrationDb('tenants')
      .insert({ code: `LOTS-TEST-${randomUUID()}`, name: 'Lots integration test' })
      .returning(['id']);
    tenantId = tenant.id;
    const [otherTenant] = await migrationDb('tenants')
      .insert({ code: `LOTS-OTHER-${randomUUID()}`, name: 'Other lot tenant' })
      .returning(['id']);
    otherTenantId = otherTenant.id;

    const warehouse = await stockService.createWarehouse(tenantId, null, {
      code: 'LOTS-MAIN',
      name: 'Dépôt lots',
    });
    warehouseId = warehouse.id;
    const source = await stockService.createLocation(tenantId, null, {
      warehouseId,
      code: 'LOTS-SOURCE',
      name: 'Source lots',
    });
    const destination = await stockService.createLocation(tenantId, null, {
      warehouseId,
      code: 'LOTS-DESTINATION',
      name: 'Destination lots',
    });
    sourceLocationId = source.id;
    destinationLocationId = destination.id;
    const product = await stockService.createProduct(tenantId, null, {
      sku: 'LOT-TRACKED',
      name: 'Produit suivi par lot',
      lotTrackingEnabled: true,
      expiryTrackingEnabled: true,
    });
    productId = product.id;

    lotA = await lotsService.createLot(tenantId, null, {
      productId,
      lotNumber: 'LOT-A',
      manufacturedOn: '2026-01-01',
      expiresOn: '2027-01-01',
      idempotencyKey: randomUUID(),
    });
    lotB = await lotsService.createLot(tenantId, null, {
      productId,
      lotNumber: 'LOT-B',
      manufacturedOn: '2026-02-01',
      expiresOn: '2028-01-01',
      idempotencyKey: randomUUID(),
    });
  });

  afterAll(async () => {
    if (runtimeDb) await runtimeDb.destroy();
    if (migrationDb) await migrationDb.destroy();
  });

  it('creates tenant-scoped lots, requires exact idempotent retries, and exposes balances', async () => {
    const request = {
      productId,
      lotNumber: 'lot-idempotency',
      manufacturedOn: '2026-01-01',
      expiresOn: '2027-01-01',
      idempotencyKey: 'lots-idempotency-replay',
    };
    const created = await lotsService.createLot(tenantId, null, request);
    expect(created.lot_number).toBe('LOT-IDEMPOTENCY');
    expect(created.manufactured_on).toBe('2026-01-01');
    expect(created.expires_on).toBe('2027-01-01');
    const replay = await lotsService.createLot(tenantId, null, request);
    expect(replay.id).toBe(created.id);
    await expect(lotsService.createLot(tenantId, null, {
      ...request,
      lotNumber: 'LOT-OTHER',
    })).rejects.toMatchObject({ response: { code: 'IDEMPOTENCY_KEY_REUSED' } });
    await expect(lotsService.createLot(tenantId, null, {
      ...request,
      lotNumber: 'LOT-A',
      idempotencyKey: randomUUID(),
    })).rejects.toMatchObject({ response: { code: 'LOT_NUMBER_ALREADY_EXISTS' } });

    const creationAudit = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('audit_logs')
        .where({
          tenant_id: tenantId,
          entity_type: 'product_lot',
          entity_id: created.id,
          action: 'stock.lot.created',
        })
        .count({ total: 'id' })
        .first();
    });
    expect(Number(creationAudit.total)).toBe(1);

    await expect(lotsService.getLotBalance(otherTenantId, created.id))
      .rejects.toMatchObject({ response: { code: 'LOT_NOT_FOUND' } });
    const noTenantContextRows = await runtimeDb('product_lots').select('id');
    expect(noTenantContextRows).toEqual([]);
  });

  it('tracks multiple lots independently through atomically executed transfers', async () => {
    await expect(stockService.recordMovement(tenantId, null, {
      productId,
      locationId: sourceLocationId,
      operation: 'IN',
      quantity: 10,
      reason: 'Réception lot A',
      idempotencyKey: randomUUID(),
    })).rejects.toMatchObject({ response: { code: 'LOT_REQUIRED' } });

    await stockService.recordMovement(tenantId, null, {
      productId,
      locationId: sourceLocationId,
      lotId: lotA.id,
      operation: 'IN',
      quantity: 10,
      reason: 'Réception lot A',
      idempotencyKey: randomUUID(),
    });
    await stockService.recordMovement(tenantId, null, {
      productId,
      locationId: sourceLocationId,
      lotId: lotB.id,
      operation: 'IN',
      quantity: 10,
      reason: 'Réception lot B',
      idempotencyKey: randomUUID(),
    });

    const transfer = await transfersService.createTransfer(tenantId, null, {
      sourceLocationId,
      destinationLocationId,
      reason: 'Transfert ventilé par lot',
      idempotencyKey: randomUUID(),
      lines: [
        { productId, lotId: lotA.id, quantity: 3 },
        { productId, lotId: lotB.id, quantity: 2 },
      ],
    });
    await transfersService.executeTransfer(tenantId, null, transfer.id);

    await expect(stockService.getCurrentStock(
      tenantId,
      productId,
      sourceLocationId,
      lotA.id,
    )).resolves.toBe(7);
    await expect(stockService.getCurrentStock(
      tenantId,
      productId,
      destinationLocationId,
      lotA.id,
    )).resolves.toBe(3);
    await expect(stockService.getCurrentStock(
      tenantId,
      productId,
      sourceLocationId,
      lotB.id,
    )).resolves.toBe(8);
    await expect(lotsService.getLotBalance(tenantId, lotB.id))
      .resolves.toMatchObject({ balance: 10 });

    const lotMovements = await stockService.listMovements(tenantId, {
      lotId: lotA.id,
      pageSize: 10,
    });
    expect(lotMovements.items.length).toBeGreaterThanOrEqual(3);
    expect(lotMovements.items.every((entry) => entry.lotId === lotA.id)).toBe(true);

    const lots = await lotsService.listLots(tenantId, { productId });
    expect(lots.items.find((item) => item.id === lotA.id).onHand).toBe(10);
    expect(lots.items.find((item) => item.id === lotA.id).expiresOn).toBe('2027-01-01');
    expect(lots.items.find((item) => item.id === lotB.id).onHand).toBe(10);
  });

  it('serializes competing withdrawals and permanently blocks recalled or expired lots', async () => {
    const concurrentLot = await lotsService.createLot(tenantId, null, {
      productId,
      lotNumber: 'LOT-CONCURRENT',
      expiresOn: '2028-01-01',
      idempotencyKey: randomUUID(),
    });
    await stockService.recordMovement(tenantId, null, {
      productId,
      locationId: sourceLocationId,
      lotId: concurrentLot.id,
      operation: 'IN',
      quantity: 10,
      reason: 'Stock initial lot concurrent',
      idempotencyKey: randomUUID(),
    });
    const attempts = await Promise.allSettled([
      stockService.recordMovement(tenantId, null, {
        productId,
        locationId: sourceLocationId,
        lotId: concurrentLot.id,
        operation: 'OUT',
        quantity: 7,
        reason: 'Sortie concurrente A',
        idempotencyKey: randomUUID(),
      }),
      stockService.recordMovement(tenantId, null, {
        productId,
        locationId: sourceLocationId,
        lotId: concurrentLot.id,
        operation: 'OUT',
        quantity: 7,
        reason: 'Sortie concurrente B',
        idempotencyKey: randomUUID(),
      }),
    ]);
    expect(attempts.filter((attempt) => attempt.status === 'fulfilled')).toHaveLength(1);
    expect(attempts.filter((attempt) => attempt.status === 'rejected')).toHaveLength(1);
    await expect(stockService.getCurrentStock(
      tenantId,
      productId,
      sourceLocationId,
      concurrentLot.id,
    )).resolves.toBe(3);

    const recalled = await lotsService.recallLot(tenantId, null, lotA.id, {
      reason: 'Rappel qualité fournisseur',
    });
    expect(recalled.status).toBe('recalled');
    await expect(lotsService.recallLot(tenantId, null, lotA.id, {
      reason: 'Rappel qualité fournisseur',
    })).resolves.toMatchObject({ status: 'recalled' });
    const recallAudit = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('audit_logs')
        .where({
          tenant_id: tenantId,
          entity_type: 'product_lot',
          entity_id: lotA.id,
          action: 'stock.lot.recalled',
        })
        .count({ total: 'id' })
        .first();
    });
    expect(Number(recallAudit.total)).toBe(1);
    await expect(stockService.recordMovement(tenantId, null, {
      productId,
      locationId: sourceLocationId,
      lotId: lotA.id,
      operation: 'OUT',
      quantity: 1,
      reason: 'Sortie bloquée',
      idempotencyKey: randomUUID(),
    })).rejects.toMatchObject({ response: { code: 'LOT_RECALLED' } });

    const expiredLot = await lotsService.createLot(tenantId, null, {
      productId,
      lotNumber: 'LOT-EXPIRED',
      expiresOn: '2020-01-01',
      idempotencyKey: randomUUID(),
    });
    await expect(stockService.recordMovement(tenantId, null, {
      productId,
      locationId: sourceLocationId,
      lotId: expiredLot.id,
      operation: 'IN',
      quantity: 1,
      reason: 'Réception d’un lot expiré',
      idempotencyKey: randomUUID(),
    })).rejects.toMatchObject({ response: { code: 'LOT_EXPIRED' } });
  });

  it('protects product tracking policy and lot state against direct SQL mutation', async () => {
    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('stock_entries').insert({
        tenant_id: tenantId,
        product_id: productId,
        operation: 'IN',
        quantity: 1,
        reason: 'Mouvement direct sans lot',
        idempotency_key: randomUUID(),
      });
    })).rejects.toThrow(/lot-tracked products require a lot/);

    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('products')
        .where({ tenant_id: tenantId, id: productId })
        .update({ lot_tracking_enabled: false });
    })).rejects.toThrow(/lot tracking policy cannot change/);

    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('product_lots')
        .where({ tenant_id: tenantId, id: lotB.id })
        .update({ status: 'recalled' });
    })).rejects.toThrow(/invalid product lot mutation/);
  });
});
