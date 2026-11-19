const { ConflictException } = require('@nestjs/common');
const { LotsService } = require('../src/modules/lots/lots.service');

const tenantId = 'c3d48f48-9846-4aeb-8e43-0d3578f63d8b';
const productId = '585bba88-4a9d-4c7e-84d0-295e17d26917';
const lotId = 'aa0e926e-e878-47c6-961a-5ba136050003';
const locationId = '639e3898-0aab-461c-b9e3-1ad36c348489';
const payload = {
  productId,
  lotNumber: ' lot-2026-a ',
  manufacturedOn: '2026-01-01',
  expiresOn: '2027-01-01',
  idempotencyKey: 'lot-create-001',
};

function createService(overrides = {}) {
  const lotsRepository = {
    lockProduct: vi.fn(),
    findByIdempotencyKey: vi.fn().mockResolvedValue(null),
    findByNumber: vi.fn(),
    createLot: vi.fn(),
    findLot: vi.fn(),
    recallLot: vi.fn(),
    listLots: vi.fn(),
    findLocation: vi.fn(),
    getBalance: vi.fn(),
    recordAudit: vi.fn().mockResolvedValue(undefined),
    ...overrides.lotsRepository,
  };
  const transactionService = {
    runForTenant: vi.fn(async (_tenantId, work) => work({})),
    ...overrides.transactionService,
  };
  return {
    service: new LotsService(lotsRepository, transactionService),
    lotsRepository,
    transactionService,
  };
}

describe('LotsService', () => {
  it('creates a normalized lot in a tenant transaction and audits it', async () => {
    const lot = {
      id: lotId,
      product_id: productId,
      lot_number: 'LOT-2026-A',
      expires_on: '2027-01-01',
      created_by: null,
    };
    const { service, lotsRepository, transactionService } = createService({
      lotsRepository: {
        lockProduct: vi.fn().mockResolvedValue({
          is_active: true,
          lot_tracking_enabled: true,
          expiry_tracking_enabled: true,
        }),
        createLot: vi.fn().mockResolvedValue(lot),
      },
    });

    await expect(service.createLot(tenantId, null, payload)).resolves.toBe(lot);
    expect(transactionService.runForTenant).toHaveBeenCalledWith(
      tenantId,
      expect.any(Function),
    );
    expect(lotsRepository.createLot).toHaveBeenCalledWith(expect.objectContaining({
      tenantId,
      lotNumber: 'LOT-2026-A',
      expiresOn: '2027-01-01',
    }), {});
    expect(lotsRepository.recordAudit).toHaveBeenCalledWith(expect.objectContaining({
      action: 'stock.lot.created',
      entityId: lotId,
    }), {});
  });

  it('requires lot tracking and configured expiry dates', async () => {
    const { service, lotsRepository } = createService({
      lotsRepository: {
        lockProduct: vi.fn()
          .mockResolvedValueOnce({
            is_active: true,
            lot_tracking_enabled: false,
            expiry_tracking_enabled: false,
          })
          .mockResolvedValueOnce({
            is_active: true,
            lot_tracking_enabled: true,
            expiry_tracking_enabled: true,
          }),
      },
    });

    await expect(service.createLot(tenantId, null, payload)).rejects.toMatchObject({
      response: { code: 'PRODUCT_NOT_LOT_TRACKED' },
    });
    await expect(service.createLot(tenantId, null, {
      ...payload,
      expiresOn: undefined,
      idempotencyKey: 'lot-create-002',
    })).rejects.toMatchObject({ response: { code: 'LOT_EXPIRY_REQUIRED' } });
    expect(lotsRepository.createLot).not.toHaveBeenCalled();
  });

  it('replays identical lot creation but rejects idempotency payload changes', async () => {
    const existing = {
      product_id: productId,
      lot_number: 'LOT-2026-A',
      manufactured_on: new Date('2026-01-01T00:00:00.000Z'),
      expires_on: '2027-01-01',
      created_by: null,
    };
    const { service, lotsRepository } = createService({
      lotsRepository: {
        findByIdempotencyKey: vi.fn().mockResolvedValue(existing),
      },
    });
    await expect(service.createLot(tenantId, null, payload)).resolves.toBe(existing);
    await expect(service.createLot(tenantId, null, {
      ...payload,
      lotNumber: 'LOT-OTHER',
    })).rejects.toBeInstanceOf(ConflictException);
    expect(lotsRepository.lockProduct).not.toHaveBeenCalled();
  });

  it('recalls a lot once and allows an exact retry only', async () => {
    const active = { id: lotId, product_id: productId, status: 'active' };
    const recalled = {
      ...active,
      status: 'recalled',
      recall_reason: 'Rappel fournisseur',
    };
    const { service, lotsRepository } = createService({
      lotsRepository: {
        findLot: vi.fn()
          .mockResolvedValueOnce(active)
          .mockResolvedValueOnce(recalled)
          .mockResolvedValueOnce(recalled),
        recallLot: vi.fn().mockResolvedValue(recalled),
      },
    });

    await expect(service.recallLot(tenantId, null, lotId, {
      reason: 'Rappel fournisseur',
    })).resolves.toBe(recalled);
    await expect(service.recallLot(tenantId, null, lotId, {
      reason: 'Rappel fournisseur',
    })).resolves.toBe(recalled);
    await expect(service.recallLot(tenantId, null, lotId, {
      reason: 'Autre motif différent',
    })).rejects.toMatchObject({ response: { code: 'LOT_ALREADY_RECALLED' } });
    expect(lotsRepository.recallLot).toHaveBeenCalledTimes(1);
    expect(lotsRepository.recordAudit).toHaveBeenCalledTimes(1);
  });

  it('returns a tenant-scoped lot balance with an optional location', async () => {
    const lot = { id: lotId, product_id: productId };
    const { service, lotsRepository, transactionService } = createService({
      lotsRepository: {
        findLot: vi.fn().mockResolvedValue(lot),
        findLocation: vi.fn().mockResolvedValue({ id: locationId }),
        getBalance: vi.fn().mockResolvedValue(7),
      },
    });

    await expect(service.getLotBalance(tenantId, lotId, locationId)).resolves.toEqual({
      lotId,
      productId,
      locationId,
      balance: 7,
    });
    expect(transactionService.runForTenant).toHaveBeenCalledWith(
      tenantId,
      expect.any(Function),
      { isolationLevel: 'repeatable read', readOnly: true },
    );
  });
});
