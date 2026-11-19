const { TransfersService } = require('../src/modules/transfers/transfers.service');

const tenantId = 'c3d48f48-9846-4aeb-8e43-0d3578f63d8b';
const userId = '86d070dd-9122-4e51-9582-cd3ec81a4de2';
const warehouseId = '8a395acc-34f5-4db4-b37c-0231f3a5aadc';
const sourceLocationId = '639e3898-0aab-461c-b9e3-1ad36c348489';
const destinationLocationId = 'c4abf31c-113e-44ad-8456-1f91c07589c9';
const productId = '585bba88-4a9d-4c7e-84d0-295e17d26917';
const lotId = 'aa0e926e-e878-47c6-961a-5ba136050003';
const secondLotId = 'aa0e926e-e878-47c6-961a-5ba136050004';
const transferId = 'aa0e926e-e878-47c6-961a-5ba136050001';
const lineId = 'aa0e926e-e878-47c6-961a-5ba136050002';

const payload = {
  sourceLocationId,
  destinationLocationId,
  reason: 'Réapprovisionnement interne',
  idempotencyKey: 'transfer-test-1',
  lines: [{ productId, quantity: 3 }],
};

function createService(overrides = {}) {
  const transfersRepository = {
    findByIdempotencyKey: vi.fn().mockResolvedValue(null),
    findTransfer: vi.fn(),
    findLines: vi.fn(),
    getTransfer: vi.fn(),
    createTransfer: vi.fn(),
    lockLocations: vi.fn(),
    lockProducts: vi.fn(),
    listTransfers: vi.fn(),
    updateStatus: vi.fn(),
    recordAudit: vi.fn(),
    ...overrides.transfersRepository,
  };
  const stockRepository = {
    getCurrentStock: vi.fn().mockResolvedValue(10),
    createEntry: vi.fn()
      .mockResolvedValueOnce({ entry: { id: 'entry-out' }, created: true })
      .mockResolvedValueOnce({ entry: { id: 'entry-in' }, created: true }),
    recordAudit: vi.fn(),
    ...overrides.stockRepository,
  };
  const transactionService = {
    runForTenant: vi.fn(async (_tenantId, work) => work({})),
    ...overrides.transactionService,
  };
  const workflowService = {
    createInstanceInTransaction: vi.fn(),
    findInstancesBySubjectInTransaction: vi.fn().mockResolvedValue([]),
    ...overrides.workflowService,
  };
  return {
    service: new TransfersService(
      transfersRepository,
      stockRepository,
      transactionService,
      workflowService,
    ),
    transfersRepository,
    stockRepository,
    transactionService,
    workflowService,
  };
}

describe('TransfersService', () => {
  it('creates same-warehouse transfers idempotently and audits them', async () => {
    const created = {
      id: transferId,
      sourceLocationId,
      destinationLocationId,
      createdBy: userId,
      reason: payload.reason,
      lines: [{ id: lineId, productId, quantity: 3 }],
    };
    const { service, transfersRepository } = createService({
      transfersRepository: {
        lockLocations: vi.fn().mockResolvedValue([
          { id: sourceLocationId, warehouse_id: warehouseId, is_active: true },
          { id: destinationLocationId, warehouse_id: warehouseId, is_active: true },
        ]),
        lockProducts: vi.fn().mockResolvedValue([{ id: productId, is_active: true }]),
        createTransfer: vi.fn().mockResolvedValue(created),
      },
    });

    await expect(service.createTransfer(
      tenantId,
      userId,
      payload,
      'transfer-create-request',
    )).resolves.toBe(created);
    expect(transfersRepository.createTransfer).toHaveBeenCalledWith(
      expect.objectContaining({ tenantId, createdBy: userId, warehouseId }),
      {},
    );
    expect(transfersRepository.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'stock.transfer.created',
        entityId: transferId,
        metadata: expect.objectContaining({
          fromStatus: null,
          toStatus: 'pending',
          requestId: 'transfer-create-request',
        }),
      }),
      {},
    );
  });

  it('creates transfers between different warehouses with both scopes', async () => {
    const created = {
      id: transferId,
      sourceLocationId,
      destinationLocationId,
      createdBy: userId,
      reason: payload.reason,
      lines: [{ id: lineId, productId, quantity: 3 }],
    };
    const { service, transfersRepository } = createService({
      transfersRepository: {
        lockLocations: vi.fn().mockResolvedValue([
          { id: sourceLocationId, warehouse_id: warehouseId, is_active: true },
          { id: destinationLocationId, warehouse_id: transferId, is_active: true },
        ]),
        lockProducts: vi.fn().mockResolvedValue([{ id: productId, is_active: true }]),
        createTransfer: vi.fn().mockResolvedValue(created),
      },
    });

    await expect(service.createTransfer(tenantId, userId, payload))
      .resolves.toBe(created);
    expect(transfersRepository.createTransfer).toHaveBeenCalledWith(
      expect.objectContaining({
        warehouseId,
        destinationWarehouseId: transferId,
      }),
      {},
    );
  });

  it('creates separately idempotent transfer lines for multiple lots of one product', async () => {
    const request = {
      ...payload,
      lines: [
        { productId, lotId, quantity: 3 },
        { productId, lotId: secondLotId, quantity: 2 },
      ],
    };
    const created = { id: transferId, lines: request.lines };
    const { service, transfersRepository, stockRepository } = createService({
      transfersRepository: {
        lockLocations: vi.fn().mockResolvedValue([
          { id: sourceLocationId, warehouse_id: warehouseId, is_active: true },
          { id: destinationLocationId, warehouse_id: warehouseId, is_active: true },
        ]),
        lockProducts: vi.fn().mockResolvedValue([{
          id: productId,
          is_active: true,
          lot_tracking_enabled: true,
          expiry_tracking_enabled: true,
        }]),
        createTransfer: vi.fn().mockResolvedValue(created),
      },
      stockRepository: {
        lockLot: vi.fn()
          .mockResolvedValueOnce({
            id: lotId,
            status: 'active',
            expires_on: '2027-01-01',
            isExpired: false,
          })
          .mockResolvedValueOnce({
            id: secondLotId,
            status: 'active',
            expires_on: '2027-01-01',
            isExpired: false,
          }),
      },
    });

    await expect(service.createTransfer(tenantId, userId, request)).resolves.toBe(created);
    expect(transfersRepository.lockProducts).toHaveBeenCalledWith(
      tenantId,
      [productId],
      {},
    );
    expect(transfersRepository.createTransfer).toHaveBeenCalledWith(
      expect.objectContaining({ lines: request.lines }),
      {},
    );
    expect(stockRepository.lockLot).toHaveBeenCalledTimes(2);
  });

  it('requires an idempotent replay to match the attached approval definition', async () => {
    const { service } = createService();
    const existing = {
      sourceLocationId,
      destinationLocationId,
      reason: payload.reason,
      createdBy: userId,
      workflowInstances: [{ definitionId: warehouseId }],
      lines: [{ productId, quantity: 3 }],
    };

    let mismatchError;
    try {
      service.resolveIdempotentReplay(existing, payload, userId);
    } catch (error) {
      mismatchError = error;
    }
    expect(mismatchError).toMatchObject({
      response: { code: 'IDEMPOTENCY_KEY_REUSED' },
    });
    expect(() => service.resolveIdempotentReplay(existing, {
      ...payload,
      approvalDefinitionId: warehouseId,
    }, userId)).not.toThrow();
    let unexpectedApprovalError;
    try {
      service.resolveIdempotentReplay({
        ...existing,
        workflowInstances: [],
      }, {
        ...payload,
        approvalDefinitionId: warehouseId,
      }, userId);
    } catch (error) {
      unexpectedApprovalError = error;
    }
    expect(unexpectedApprovalError).toMatchObject({
      response: { code: 'IDEMPOTENCY_KEY_REUSED' },
    });
  });

  it('writes both ledger sides atomically and treats a completed replay as a no-op', async () => {
    const completed = { id: transferId, status: 'completed', lines: [] };
    const { service, transfersRepository, stockRepository } = createService({
      transfersRepository: {
        findTransfer: vi.fn().mockResolvedValue({
          id: transferId,
          status: 'pending',
          source_location_id: sourceLocationId,
          destination_location_id: destinationLocationId,
          reason: payload.reason,
        }),
        findLines: vi.fn().mockResolvedValue([{ id: lineId, productId, quantity: 3 }]),
        lockLocations: vi.fn().mockResolvedValue([
          { id: sourceLocationId, is_active: true, is_virtual: false },
          { id: destinationLocationId, is_active: true, is_virtual: false },
        ]),
        lockProducts: vi.fn().mockResolvedValue([{ id: productId, is_active: true }]),
        updateStatus: vi.fn().mockResolvedValue([{ id: transferId }]),
        getTransfer: vi.fn().mockResolvedValue(completed),
      },
    });

    await expect(service.executeTransfer(tenantId, userId, transferId)).resolves.toBe(completed);
    expect(stockRepository.createEntry).toHaveBeenCalledTimes(2);
    expect(stockRepository.recordAudit).toHaveBeenCalledTimes(2);
    expect(transfersRepository.updateStatus).toHaveBeenCalledWith(
      tenantId,
      transferId,
      'completed',
      {},
    );
    transfersRepository.findTransfer.mockResolvedValue({
      id: transferId,
      status: 'completed',
    });
    stockRepository.createEntry.mockClear();

    await expect(service.executeTransfer(tenantId, userId, transferId)).resolves.toBe(completed);
    expect(stockRepository.createEntry).not.toHaveBeenCalled();
  });

  it('leaves pending transfers untouched when source stock is insufficient', async () => {
    const { service, transfersRepository, stockRepository } = createService({
      transfersRepository: {
        findTransfer: vi.fn().mockResolvedValue({
          id: transferId,
          status: 'pending',
          source_location_id: sourceLocationId,
          destination_location_id: destinationLocationId,
        }),
        findLines: vi.fn().mockResolvedValue([{ id: lineId, productId, quantity: 3 }]),
        lockLocations: vi.fn().mockResolvedValue([
          { id: sourceLocationId, is_active: true, is_virtual: false },
          { id: destinationLocationId, is_active: true, is_virtual: false },
        ]),
        lockProducts: vi.fn().mockResolvedValue([{ id: productId, is_active: true }]),
      },
      stockRepository: {
        getCurrentStock: vi.fn().mockResolvedValue(2),
      },
    });

    await expect(service.executeTransfer(tenantId, userId, transferId)).rejects.toMatchObject({
      response: { code: 'INSUFFICIENT_STOCK', currentStock: 2, requested: 3 },
    });
    expect(stockRepository.createEntry).not.toHaveBeenCalled();
    expect(transfersRepository.updateStatus).not.toHaveBeenCalled();
  });

  it('cancels a pending transfer once without changing stock', async () => {
    const cancelled = { id: transferId, status: 'cancelled' };
    const { service, transfersRepository, stockRepository } = createService({
      transfersRepository: {
        findTransfer: vi.fn()
          .mockResolvedValueOnce({ id: transferId, status: 'pending' })
          .mockResolvedValueOnce({ id: transferId, status: 'cancelled' }),
        updateStatus: vi.fn().mockResolvedValue([{ id: transferId }]),
        getTransfer: vi.fn().mockResolvedValue(cancelled),
      },
    });

    await expect(service.cancelTransfer(tenantId, userId, transferId)).resolves.toBe(cancelled);
    await expect(service.cancelTransfer(tenantId, userId, transferId)).resolves.toBe(cancelled);
    expect(transfersRepository.updateStatus).toHaveBeenCalledTimes(1);
    expect(stockRepository.createEntry).not.toHaveBeenCalled();
  });
});
