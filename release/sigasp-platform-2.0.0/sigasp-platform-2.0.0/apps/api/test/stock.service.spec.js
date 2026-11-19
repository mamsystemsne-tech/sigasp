const { ConflictException } = require('@nestjs/common');
const { StockService } = require('../src/modules/stock/stock.service');

const tenantId = 'c3d48f48-9846-4aeb-8e43-0d3578f63d8b';
const productId = '585bba88-4a9d-4c7e-84d0-295e17d26917';
const lotId = 'aa0e926e-e878-47c6-961a-5ba136050003';
const locationId = '639e3898-0aab-461c-b9e3-1ad36c348489';
const warehouseId = '8a395acc-34f5-4db4-b37c-0231f3a5aadc';
const movement = {
  productId,
  operation: 'IN',
  quantity: 5,
  referenceCode: null,
  reason: 'Réception initiale',
  idempotencyKey: 'receipt-001',
  metadata: { source: 'test' },
};

function createService(repositoryOverrides = {}) {
  const stockRepository = {
    createProduct: vi.fn(),
    createWarehouse: vi.fn(),
    listWarehouses: vi.fn(),
    lockWarehouse: vi.fn(),
    createLocation: vi.fn(),
    listLocations: vi.fn(),
    ensureUnallocatedLocation: vi.fn().mockResolvedValue({
      id: locationId,
      is_active: true,
      is_virtual: true,
    }),
    lockLocation: vi.fn().mockResolvedValue({
      id: locationId,
      is_active: true,
      is_virtual: false,
    }),
    findLocation: vi.fn(),
    recordAudit: vi.fn().mockResolvedValue(undefined),
    listProducts: vi.fn(),
    listEntries: vi.fn(),
    lockProduct: vi.fn(),
    findEntryByIdempotencyKey: vi.fn().mockResolvedValue(null),
    getCurrentStock: vi.fn().mockResolvedValue(0),
    createEntry: vi.fn(),
    ...repositoryOverrides,
  };
  const transactionService = {
    runForTenant: vi.fn(async (_tenantId, work) => work({})),
  };
  return {
    service: new StockService(stockRepository, transactionService),
    stockRepository,
    transactionService,
  };
}

describe('StockService', () => {
  it('creates a product only inside a tenant transaction', async () => {
    const expected = { id: productId, sku: 'SKU-01' };
    const { service, stockRepository, transactionService } = createService({
      createProduct: vi.fn().mockResolvedValue(expected),
    });

    await expect(service.createProduct(tenantId, null, {
      sku: ' SKU-01 ',
      name: 'Produit test',
    })).resolves.toBe(expected);

    expect(transactionService.runForTenant).toHaveBeenCalledWith(
      tenantId,
      expect.any(Function),
    );
    expect(stockRepository.createProduct).toHaveBeenCalledWith(expect.objectContaining({
      tenantId,
      sku: 'SKU-01',
      unit: 'unit',
    }), {});
    expect(stockRepository.recordAudit).toHaveBeenCalledWith(expect.objectContaining({
      action: 'stock.product.created',
      entityId: expected.id,
    }), {});
  });

  it('creates warehouses and locations transactionally with audit events', async () => {
    const warehouse = { id: warehouseId, code: 'MAIN' };
    const location = { id: locationId, code: 'A-01' };
    const { service, stockRepository, transactionService } = createService({
      createWarehouse: vi.fn().mockResolvedValue(warehouse),
      lockWarehouse: vi.fn().mockResolvedValue({ id: warehouse.id, is_active: true }),
      createLocation: vi.fn().mockResolvedValue(location),
    });

    await expect(service.createWarehouse(tenantId, productId, {
      code: ' main ',
      name: 'Dépôt central',
    })).resolves.toBe(warehouse);
    await expect(service.createLocation(tenantId, productId, {
      warehouseId: warehouse.id,
      code: ' a-01 ',
      name: 'Rayonnage A-01',
    })).resolves.toBe(location);

    expect(stockRepository.createWarehouse).toHaveBeenCalledWith(
      { tenantId, code: 'MAIN', name: 'Dépôt central' },
      {},
    );
    expect(stockRepository.createLocation).toHaveBeenCalledWith(
      { tenantId, warehouseId: warehouse.id, code: 'A-01', name: 'Rayonnage A-01' },
      {},
    );
    expect(stockRepository.recordAudit).toHaveBeenCalledWith(expect.objectContaining({
      action: 'stock.warehouse.created',
      entityId: warehouse.id,
    }), {});
    expect(transactionService.runForTenant).toHaveBeenCalledTimes(2);
  });

  it('rejects duplicate tenant-local product SKUs', async () => {
    const { service } = createService({
      createProduct: vi.fn().mockResolvedValue(null),
    });

    await expect(service.createProduct(tenantId, null, {
      sku: 'SKU-01',
      name: 'Produit test',
    })).rejects.toMatchObject({ response: { code: 'PRODUCT_SKU_ALREADY_EXISTS' } });
  });

  it('locks the product before checking balance and recording an outgoing movement', async () => {
    const order = [];
    const { service, stockRepository } = createService({
      lockProduct: vi.fn(async () => { order.push('lock'); return { is_active: true }; }),
      getCurrentStock: vi.fn(async () => { order.push('balance'); return 8; }),
      createEntry: vi.fn(async () => {
        order.push('insert');
        return { entry: { id: 'entry-1' }, created: true };
      }),
    });

    await service.recordMovement(tenantId, null, { ...movement, operation: 'OUT' });

    expect(order).toEqual(['lock', 'balance', 'insert']);
    expect(stockRepository.recordAudit).toHaveBeenCalledWith(expect.objectContaining({
      action: 'stock.movement.recorded',
      entityType: 'stock_entry',
    }), {});
  });

  it('rejects an outgoing movement that would make stock negative', async () => {
    const { service, stockRepository } = createService({
      lockProduct: vi.fn().mockResolvedValue({ is_active: true }),
      getCurrentStock: vi.fn().mockResolvedValue(2),
    });

    await expect(service.recordMovement(tenantId, null, {
      ...movement,
      operation: 'OUT',
      quantity: 3,
    })).rejects.toMatchObject({
      response: { code: 'INSUFFICIENT_STOCK', currentStock: 2, requested: 3 },
    });
    expect(stockRepository.createEntry).not.toHaveBeenCalled();
  });

  it('requires an active lot for tracked product movements and checks its own balance', async () => {
    const { service, stockRepository } = createService({
      lockProduct: vi.fn().mockResolvedValue({
        is_active: true,
        lot_tracking_enabled: true,
        expiry_tracking_enabled: true,
      }),
      lockLot: vi.fn().mockResolvedValue({
        id: lotId,
        status: 'active',
        expires_on: '2027-01-01',
        isExpired: false,
      }),
      createEntry: vi.fn().mockResolvedValue({
        entry: { id: 'entry-lot' },
        created: true,
      }),
    });

    await expect(service.recordMovement(tenantId, null, {
      ...movement,
      lotId,
    })).resolves.toMatchObject({ id: 'entry-lot' });
    expect(stockRepository.getCurrentStock).toHaveBeenCalledWith(
      tenantId,
      productId,
      {},
      expect.objectContaining({ id: locationId }),
      lotId,
    );
    expect(stockRepository.createEntry).toHaveBeenCalledWith(
      expect.objectContaining({ lotId }),
      {},
    );
  });

  it('rejects missing, recalled, and expired lots before inserting movement rows', async () => {
    const trackedProduct = {
      is_active: true,
      lot_tracking_enabled: true,
      expiry_tracking_enabled: true,
    };
    const { service, stockRepository } = createService({
      lockProduct: vi.fn().mockResolvedValue(trackedProduct),
      lockLot: vi.fn()
        .mockResolvedValueOnce({ id: lotId, status: 'recalled', isExpired: false })
        .mockResolvedValueOnce({ id: lotId, status: 'active', isExpired: true }),
    });

    await expect(service.recordMovement(tenantId, null, movement)).rejects.toMatchObject({
      response: { code: 'LOT_REQUIRED' },
    });
    await expect(service.recordMovement(tenantId, null, { ...movement, lotId }))
      .rejects.toMatchObject({ response: { code: 'LOT_RECALLED' } });
    await expect(service.recordMovement(tenantId, null, { ...movement, lotId }))
      .rejects.toMatchObject({ response: { code: 'LOT_EXPIRED' } });
    expect(stockRepository.createEntry).not.toHaveBeenCalled();
  });

  it('uses the unallocated location for legacy requests and records explicit locations', async () => {
    const { service, stockRepository } = createService({
      lockLocation: vi.fn().mockResolvedValue({
        id: locationId,
        is_active: true,
        is_virtual: false,
      }),
      lockProduct: vi.fn().mockResolvedValue({ is_active: true }),
      createEntry: vi.fn().mockResolvedValue({
        entry: { id: 'entry-1' },
        created: true,
      }),
    });

    await service.recordMovement(tenantId, null, movement);
    expect(stockRepository.ensureUnallocatedLocation).toHaveBeenCalledWith(tenantId, {});
    expect(stockRepository.createEntry).toHaveBeenCalledWith(
      expect.objectContaining({ locationId }),
      {},
    );
    stockRepository.createEntry.mockClear();

    await service.recordMovement(tenantId, null, { ...movement, locationId });
    expect(stockRepository.lockLocation).toHaveBeenCalledWith(tenantId, locationId, {});
    expect(stockRepository.createEntry).toHaveBeenCalledWith(
      expect.objectContaining({ locationId }),
      {},
    );
  });

  it('returns an identical replay without creating a second ledger entry', async () => {
    const existing = {
      product_id: productId,
      operation: 'IN',
      quantity: 5,
      reference_code: null,
      reason: 'Réception initiale',
      created_by: null,
      metadata: { source: 'test' },
    };
    const { service, stockRepository } = createService({
      findEntryByIdempotencyKey: vi.fn().mockResolvedValue(existing),
    });

    await expect(service.recordMovement(tenantId, null, movement)).resolves.toBe(existing);
    expect(stockRepository.lockProduct).not.toHaveBeenCalled();
    expect(stockRepository.createEntry).not.toHaveBeenCalled();
    expect(stockRepository.recordAudit).not.toHaveBeenCalled();
  });

  it('rejects reuse of an idempotency key for different movement data', async () => {
    const existing = {
      product_id: productId,
      operation: 'IN',
      quantity: 5,
      reference_code: null,
      reason: 'Réception initiale',
      created_by: null,
      metadata: { source: 'test' },
    };
    const { service } = createService({
      findEntryByIdempotencyKey: vi.fn().mockResolvedValue(existing),
    });

    await expect(service.recordMovement(tenantId, null, {
      ...movement,
      quantity: 6,
    })).rejects.toBeInstanceOf(ConflictException);
  });

  it('validates quantities and tenant identifiers before opening a transaction', async () => {
    const { service, transactionService } = createService();

    await expect(service.recordMovement(tenantId, null, {
      ...movement,
      quantity: 0,
    })).rejects.toThrow();
    await expect(service.createProduct('not-a-uuid', null, {
      sku: 'SKU-01',
      name: 'Produit test',
    })).rejects.toThrow();
    expect(transactionService.runForTenant).not.toHaveBeenCalled();
  });

  it('lists filtered products in a tenant transaction with bounded pagination metadata', async () => {
    const repositoryResult = { items: [{ id: productId }], totalItems: 51 };
    const { service, stockRepository, transactionService } = createService({
      listProducts: vi.fn().mockResolvedValue(repositoryResult),
    });

    await expect(service.listProducts(tenantId, {
      page: '2',
      pageSize: '25',
      search: ' SKU ',
      isActive: 'false',
    })).resolves.toEqual({
      items: repositoryResult.items,
      page: 2,
      pageSize: 25,
      totalItems: 51,
      totalPages: 3,
    });
    expect(stockRepository.listProducts).toHaveBeenCalledWith(
      tenantId,
      { page: 2, pageSize: 25, search: 'SKU', isActive: false },
      {},
    );
    expect(transactionService.runForTenant).toHaveBeenCalledWith(
      tenantId,
      expect.any(Function),
      { isolationLevel: 'repeatable read', readOnly: true },
    );
  });

  it('lists movements with validated operation and date filters', async () => {
    const repositoryResult = { items: [], totalItems: 0 };
    const { service, stockRepository } = createService({
      listEntries: vi.fn().mockResolvedValue(repositoryResult),
    });

    await expect(service.listMovements(tenantId, {
      operation: 'OUT',
      from: '2026-01-01T00:00:00Z',
      to: '2026-01-31T23:59:59Z',
    })).resolves.toMatchObject({
      items: [],
      page: 1,
      pageSize: 25,
      totalItems: 0,
      totalPages: 0,
    });
    expect(stockRepository.listEntries).toHaveBeenCalledWith(
      tenantId,
      {
        page: 1,
        pageSize: 25,
        operation: 'OUT',
        from: '2026-01-01T00:00:00Z',
        to: '2026-01-31T23:59:59Z',
      },
      {},
      null,
    );
  });

  it('rejects invalid pagination and reversed movement date ranges', async () => {
    const { service, transactionService } = createService();

    await expect(service.listProducts(tenantId, { pageSize: 101 })).rejects.toThrow();
    await expect(service.listMovements(tenantId, {
      from: '2026-02-01T00:00:00Z',
      to: '2026-01-01T00:00:00Z',
    })).rejects.toThrow();
    expect(transactionService.runForTenant).not.toHaveBeenCalled();
  });
});
