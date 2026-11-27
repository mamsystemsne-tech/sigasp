const { ProcurementService } = require('../src/modules/procurement/procurement.service');

const tenantId = 'c3d48f48-9846-4aeb-8e43-0d3578f63d8b';
const requesterId = '86d070dd-9122-4e51-9582-cd3ec81a4de2';
const requestId = 'aa0e926e-e878-47c6-961a-5ba136050001';
const definitionId = 'aa0e926e-e878-47c6-961a-5ba136050002';
const instanceId = 'aa0e926e-e878-47c6-961a-5ba136050003';
const quoteId = 'aa0e926e-e878-47c6-961a-5ba136050004';
const requestPayload = {
  code: 'PR-001',
  title: 'Équipement',
  currency: 'eur',
  idempotencyKey: 'request-1',
  lines: [{
    description: 'Unité de test',
    quantity: '2',
    estimatedUnitPrice: '12.5',
  }],
};

function createService(overrides = {}) {
  const procurementRepository = {
    createSupplier: vi.fn(),
    recordAudit: vi.fn(),
    findRequestByIdempotencyKey: vi.fn().mockResolvedValue(null),
    findRequestByCode: vi.fn(),
    findActiveProducts: vi.fn().mockResolvedValue([]),
    createRequest: vi.fn().mockResolvedValue({ id: requestId }),
    setApprovalInstance: vi.fn().mockResolvedValue([{ id: requestId }]),
    getRequest: vi.fn(),
    findRequest: vi.fn(),
    createQuote: vi.fn(),
    findSupplier: vi.fn(),
    listRequestLines: vi.fn(),
    findQuoteByIdempotencyKey: vi.fn(),
    findRequestByAwardIdempotencyKey: vi.fn(),
    findQuote: vi.fn(),
    awardRequest: vi.fn(),
    updateQuoteStatus: vi.fn(),
    rejectOtherQuotes: vi.fn(),
    ...overrides.procurementRepository,
  };
  const transactionService = {
    runForTenant: vi.fn(async (_tenantId, work) => work({ fn: { now: vi.fn() } })),
    ...overrides.transactionService,
  };
  const workflowService = {
    createInstanceInTransaction: vi.fn().mockResolvedValue({ id: instanceId, state: 'pending' }),
    getInstanceInTransaction: vi.fn(),
    ...overrides.workflowService,
  };
  const stockService = {
    recordMovementInTransaction: vi.fn(),
    ...overrides.stockService,
  };
  return {
    service: new ProcurementService(
      procurementRepository,
      transactionService,
      workflowService,
      stockService,
    ),
    procurementRepository,
    transactionService,
    workflowService,
    stockService,
  };
}

describe('ProcurementService', () => {
  it('creates a normalized request and its approval instance in one transaction', async () => {
    const expected = {
      id: requestId,
      code: 'PR-001',
      approvalInstanceId: instanceId,
      approvalDefinitionId: definitionId,
      approvalState: 'pending',
    };
    const { service, procurementRepository, workflowService, transactionService } = createService({
      procurementRepository: {
        getRequest: vi.fn().mockResolvedValue(expected),
      },
    });

    await expect(service.createRequest(tenantId, requesterId, {
      ...requestPayload,
      approvalDefinitionId: definitionId,
    })).resolves.toBe(expected);
    expect(transactionService.runForTenant).toHaveBeenCalledTimes(1);
    expect(procurementRepository.createRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId,
        createdBy: requesterId,
        currency: 'EUR',
        lines: [expect.objectContaining({
          quantity: '2.000',
          estimatedUnitPrice: '12.5000',
        })],
      }),
      expect.any(Object),
    );
    expect(workflowService.createInstanceInTransaction).toHaveBeenCalledWith(
      tenantId,
      requesterId,
      expect.objectContaining({
        definitionId,
        subjectType: 'PURCHASE_REQUEST',
        subjectId: requestId,
      }),
      expect.any(Object),
      { allowPurchaseRequest: true },
    );
    expect(procurementRepository.setApprovalInstance).toHaveBeenCalledWith(
      tenantId,
      requestId,
      instanceId,
      expect.any(Object),
    );
    expect(procurementRepository.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'procurement.request.created',
        entityId: requestId,
      }),
      expect.any(Object),
    );
  });

  it('blocks quote attribution until the linked workflow is approved', async () => {
    const { service, procurementRepository } = createService({
      procurementRepository: {
        findRequest: vi.fn().mockResolvedValue({
          id: requestId,
          status: 'open',
          approval_instance_id: instanceId,
        }),
      },
      workflowService: {
        getInstanceInTransaction: vi.fn().mockResolvedValue({
          id: instanceId,
          state: 'pending',
        }),
      },
    });

    await expect(service.awardQuote(tenantId, requesterId, requestId, {
      quoteId,
      idempotencyKey: 'award-1',
    })).rejects.toMatchObject({
      response: { code: 'PROCUREMENT_APPROVAL_REQUIRED' },
    });
    expect(procurementRepository.findQuote).not.toHaveBeenCalled();
    expect(procurementRepository.awardRequest).not.toHaveBeenCalled();
  });
});
