const knexFactory = require('knex');
const { randomUUID } = require('node:crypto');
const migrationConfig = require('../knexfile');
const { createKnexEnvironments, parseEnvironment } = require('../src/config/environment');
const { TransactionService } = require('../src/database/transaction.service');
const { StockRepository } = require('../src/modules/stock/stock.repository');
const { StockService } = require('../src/modules/stock/stock.service');
const enabled = process.env.RUN_PG_INTEGRATION === 'true';

describe.skipIf(!enabled)('PostgreSQL stock integration', () => {
  let migrationDb;
  let runtimeDb;
  let service;
  let tenantId;
  let productId;
  let locationId;
  let legacyProductId;
  let concurrencyProductId;
  let listProductId;

  beforeAll(async () => {
    migrationDb = knexFactory(migrationConfig.test);
    const env = parseEnvironment(process.env);
    runtimeDb = knexFactory(createKnexEnvironments(env, 'runtime').test);
    await migrationDb.migrate.latest();
    service = new StockService(
      new StockRepository(runtimeDb),
      new TransactionService(runtimeDb),
    );

    const [tenant] = await migrationDb('tenants')
      .insert({ code: `STOCK-TEST-${randomUUID()}`, name: 'Stock integration test' })
      .returning(['id']);
    tenantId = tenant.id;

    const warehouse = await service.createWarehouse(tenantId, null, {
      code: 'main',
      name: 'Dépôt principal',
    });
    const location = await service.createLocation(tenantId, null, {
      warehouseId: warehouse.id,
      code: 'a-01',
      name: 'Rayonnage A-01',
    });
    locationId = location.id;

    const product = await service.createProduct(tenantId, null, {
      sku: 'SKU-001',
      name: 'Produit de test',
    });
    productId = product.id;

    const legacyProduct = await service.createProduct(tenantId, null, {
      sku: 'SKU-LEGACY',
      name: 'Produit historique non localisé',
    });
    legacyProductId = legacyProduct.id;

    const concurrencyProduct = await service.createProduct(tenantId, null, {
      sku: 'SKU-002',
      name: 'Produit de concurrence',
    });
    concurrencyProductId = concurrencyProduct.id;

    const listProduct = await service.createProduct(tenantId, null, {
      sku: 'LIST-001',
      name: 'Produit à filtrer',
    });
    listProductId = listProduct.id;
  });

  afterAll(async () => {
    if (runtimeDb) await runtimeDb.destroy();
    if (migrationDb) await migrationDb.destroy();
  });

  it('records tenant-scoped movements idempotently and calculates the ledger balance', async () => {
    const entry = await service.recordMovement(tenantId, null, {
      productId,
      locationId,
      operation: 'IN',
      quantity: 10,
      reason: 'Réception de test',
      idempotencyKey: randomUUID(),
    });
    const replay = await service.recordMovement(tenantId, null, {
      productId,
      locationId,
      operation: 'IN',
      quantity: 10,
      reason: 'Réception de test',
      idempotencyKey: entry.idempotency_key,
    });

    expect(replay.id).toBe(entry.id);
    expect(await service.getCurrentStock(tenantId, productId)).toBe(10);
    expect(await service.getCurrentStock(tenantId, productId, locationId)).toBe(10);

    const auditRows = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('audit_logs')
        .where({ tenant_id: tenantId, entity_id: entry.id, action: 'stock.movement.recorded' })
        .select('id');
    });
    expect(auditRows).toHaveLength(1);
  });

  it('rejects negative balances, cross-tenant reads, and ledger mutation', async () => {
    const otherTenant = await migrationDb('tenants')
      .insert({ code: `STOCK-OTHER-${randomUUID()}`, name: 'Other tenant' })
      .returning(['id']);

    await expect(service.recordMovement(tenantId, null, {
      productId,
      locationId,
      operation: 'OUT',
      quantity: 11,
      reason: 'Sortie excessive',
      idempotencyKey: randomUUID(),
    })).rejects.toMatchObject({ response: { code: 'INSUFFICIENT_STOCK' } });

    await expect(service.getCurrentStock(otherTenant[0].id, productId))
      .rejects.toMatchObject({ response: { code: 'PRODUCT_NOT_FOUND' } });

    const entry = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('stock_entries')
        .where({ tenant_id: tenantId, product_id: productId })
        .first('id');
    });
    for (const mutate of [
      (trx) => trx('stock_entries').where({ id: entry.id }).update({ quantity: 1 }),
      (trx) => trx('stock_entries').where({ id: entry.id }).del(),
    ]) {
      await expect(runtimeDb.transaction(async (trx) => {
        await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
        return mutate(trx);
      })).rejects.toThrow(/append-only/);
    }

    expect(await service.getCurrentStock(tenantId, productId)).toBe(10);
  });

  it('serializes concurrent outgoing movements to prevent overselling', async () => {
    const openingMovement = {
      productId: concurrencyProductId,
      locationId,
      operation: 'IN',
      quantity: 10,
      reason: 'Stock initial',
      idempotencyKey: randomUUID(),
    };
    const duplicateResults = await Promise.all([
      service.recordMovement(tenantId, null, openingMovement),
      service.recordMovement(tenantId, null, openingMovement),
    ]);

    expect(duplicateResults[0].id).toBe(duplicateResults[1].id);
    expect(await service.getCurrentStock(tenantId, concurrencyProductId)).toBe(10);

    const openingAuditRows = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('audit_logs')
        .where({
          tenant_id: tenantId,
          entity_id: duplicateResults[0].id,
          action: 'stock.movement.recorded',
        })
        .select('id');
    });
    expect(openingAuditRows).toHaveLength(1);

    const attempts = await Promise.allSettled([
      service.recordMovement(tenantId, null, {
        productId: concurrencyProductId,
        locationId,
        operation: 'OUT',
        quantity: 7,
        reason: 'Sortie concurrente A',
        idempotencyKey: randomUUID(),
      }),
      service.recordMovement(tenantId, null, {
        productId: concurrencyProductId,
        locationId,
        operation: 'OUT',
        quantity: 7,
        reason: 'Sortie concurrente B',
        idempotencyKey: randomUUID(),
      }),
    ]);

    expect(attempts.filter((attempt) => attempt.status === 'fulfilled')).toHaveLength(1);
    expect(attempts.filter((attempt) => attempt.status === 'rejected')).toHaveLength(1);
    expect(await service.getCurrentStock(tenantId, concurrencyProductId)).toBe(3);
  });

  it('paginates and filters products and movements within the tenant', async () => {
    const otherTenant = await migrationDb('tenants')
      .insert({ code: `STOCK-LIST-OTHER-${randomUUID()}`, name: 'Other list tenant' })
      .returning(['id']);
    await service.createProduct(otherTenant[0].id, null, {
      sku: 'LIST-SECRET',
      name: 'Produit autre tenant',
    });

    const listProduct = await service.listProducts(tenantId, {
      search: 'list-',
      pageSize: 1,
    });
    expect(listProduct.totalItems).toBe(1);
    expect(listProduct.totalPages).toBe(1);
    expect(listProduct.items.map((item) => item.id)).toContain(listProductId);
    expect(listProduct.items.some((item) => item.sku === 'LIST-SECRET')).toBe(false);
    await expect(service.listProducts(tenantId, {
      isActive: 'false',
    })).resolves.toMatchObject({ items: [], totalItems: 0 });

    const incoming = await service.recordMovement(tenantId, null, {
      productId: listProductId,
      locationId,
      operation: 'IN',
      quantity: 4,
      reason: 'Réception liste',
      idempotencyKey: randomUUID(),
    });
    await service.recordMovement(tenantId, null, {
      productId: listProductId,
      locationId,
      operation: 'OUT',
      quantity: 1,
      reason: 'Sortie liste',
      idempotencyKey: randomUUID(),
    });

    const now = new Date();
    const from = new Date(Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
    )).toISOString();
    const to = new Date(Date.parse(from) + 24 * 60 * 60 * 1000).toISOString();
    const filtered = await service.listMovements(tenantId, {
      productId: listProductId,
      locationId,
      operation: 'IN',
      from,
      to,
      pageSize: 1,
    });
    expect(filtered.totalItems).toBe(1);
    expect(filtered.items).toHaveLength(1);
    expect(filtered.items[0]).toMatchObject({
      id: incoming.id,
      productId: listProductId,
      productSku: 'LIST-001',
      operation: 'IN',
      quantity: 4,
    });

    const firstPage = await service.listMovements(tenantId, { pageSize: 2 });
    const secondPage = await service.listMovements(tenantId, { page: 2, pageSize: 2 });
    expect(firstPage.items).toHaveLength(2);
    for (let index = 1; index < firstPage.items.length; index += 1) {
      const previous = firstPage.items[index - 1];
      const current = firstPage.items[index];
      const previousTime = new Date(previous.createdAt).getTime();
      const currentTime = new Date(current.createdAt).getTime();
      expect(previousTime > currentTime
        || (previousTime === currentTime && previous.id > current.id)).toBe(true);
    }
    expect(secondPage.items.every((item) => (
      firstPage.items.every((firstItem) => firstItem.id !== item.id)
    ))).toBe(true);

    const noMatches = await service.listMovements(otherTenant[0].id);
    expect(noMatches.items).toEqual([]);
    expect(noMatches.totalItems).toBe(0);
  });

  it('keeps historical unlocated entries visible in the virtual legacy balance', async () => {
    const generated = await service.recordMovement(tenantId, null, {
      productId: legacyProductId,
      operation: 'IN',
      quantity: 6,
      reason: 'Réception historique sans emplacement',
      idempotencyKey: randomUUID(),
    });
    expect(generated.location_id).toBeTruthy();

    await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      await trx('stock_entries').insert({
        tenant_id: tenantId,
        product_id: legacyProductId,
        location_id: null,
        operation: 'IN',
        quantity: 4,
        reason: 'Écriture historique avant la localisation',
        idempotency_key: randomUUID(),
      });
    });

    const locations = await service.listLocations(tenantId);
    const legacyLocation = locations.items.find((item) => item.is_virtual);
    expect(legacyLocation).toBeTruthy();
    expect(await service.getCurrentStock(
      tenantId,
      legacyProductId,
      legacyLocation.id,
    )).toBe(10);

    const ledger = await service.listMovements(tenantId, {
      productId: legacyProductId,
      locationId: legacyLocation.id,
    });
    expect(ledger.totalItems).toBe(2);
    expect(ledger.items.some((item) => item.locationId === null)).toBe(true);
  });

  it('updates versioned Stock masters and blocks deactivation while balances or active children remain', async () => {
    const warehouse = await service.createWarehouse(tenantId, null, {
      code: `CRUD-${randomUUID()}`,
      name: 'Entrepôt CRUD',
    });
    const location = await service.createLocation(tenantId, null, {
      warehouseId: warehouse.id,
      code: `LOC-${randomUUID()}`,
      name: 'Emplacement CRUD',
    });
    const product = await service.createProduct(tenantId, null, {
      sku: `CRUD-${randomUUID()}`,
      name: 'Produit CRUD',
    });

    const renamedProduct = await service.updateProduct(tenantId, null, product.id, {
      expectedVersion: 1,
      name: 'Produit modifié',
      description: 'Version 2',
    });
    expect(renamedProduct).toMatchObject({ name: 'Produit modifié', version: 2, isActive: true });
    await expect(service.deactivateProduct(tenantId, null, product.id, { expectedVersion: 1 }))
      .rejects.toMatchObject({ response: { code: 'PRODUCT_VERSION_CONFLICT' } });

    await service.recordMovement(tenantId, null, {
      productId: product.id,
      locationId: location.id,
      operation: 'IN',
      quantity: 3,
      reason: 'Stock initial CRUD',
      idempotencyKey: randomUUID(),
    });
    await expect(service.deactivateProduct(tenantId, null, product.id, { expectedVersion: 2 }))
      .rejects.toMatchObject({ response: { code: 'PRODUCT_HAS_STOCK' } });
    await expect(service.deactivateLocation(tenantId, null, location.id, { expectedVersion: 1 }))
      .rejects.toMatchObject({ response: { code: 'LOCATION_HAS_STOCK' } });
    await expect(service.deactivateWarehouse(tenantId, null, warehouse.id, { expectedVersion: 1 }))
      .rejects.toMatchObject({ response: { code: 'WAREHOUSE_HAS_ACTIVE_LOCATIONS' } });

    await service.recordMovement(tenantId, null, {
      productId: product.id,
      locationId: location.id,
      operation: 'OUT',
      quantity: 3,
      reason: 'Vidage emplacement CRUD',
      idempotencyKey: randomUUID(),
    });
    const renamedLocation = await service.updateLocation(tenantId, null, location.id, {
      expectedVersion: 1,
      name: 'Emplacement modifié',
    });
    expect(renamedLocation).toMatchObject({ name: 'Emplacement modifié', version: 2 });
    const inactiveLocation = await service.deactivateLocation(
      tenantId, null, location.id, { expectedVersion: 2 },
    );
    expect(inactiveLocation).toMatchObject({ is_active: false, version: 3 });
    await expect(service.deactivateLocation(tenantId, null, location.id, { expectedVersion: 1 }))
      .resolves.toMatchObject({ is_active: false, version: 3 });

    const renamedWarehouse = await service.updateWarehouse(tenantId, null, warehouse.id, {
      expectedVersion: 1,
      name: 'Entrepôt modifié',
    });
    expect(renamedWarehouse).toMatchObject({ name: 'Entrepôt modifié', version: 2 });
    expect(await service.deactivateWarehouse(tenantId, null, warehouse.id, { expectedVersion: 2 }))
      .toMatchObject({ is_active: false, version: 3 });

    const inactiveProduct = await service.deactivateProduct(tenantId, null, product.id, {
      expectedVersion: 2,
    });
    expect(inactiveProduct).toMatchObject({ isActive: false, version: 3 });
    const audit = await new TransactionService(runtimeDb).runForTenant(tenantId, (trx) => trx('audit_logs')
      .where({ tenant_id: tenantId, entity_type: 'product', entity_id: product.id })
      .whereIn('action', ['stock.product.updated', 'stock.product.deactivated'])
      .count({ total: '*' }).first(), { readOnly: true });
    expect(Number(audit.total)).toBeGreaterThanOrEqual(2);
  });
});
