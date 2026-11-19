const buildSyncService = require("../src/modules/sync/service");

describe("sync service", () => {
  function buildExecutor() {
    return {
      transaction: async (callback) => callback({})
    };
  }

  const actor = {
    sub: 7,
    organizationId: 12
  };

  function buildSyncRepository(overrides = {}) {
    return {
      findByOperationId: vi.fn().mockResolvedValue(null),
      getRecordVersion: vi.fn().mockResolvedValue(null),
      saveLog: vi.fn().mockResolvedValue(undefined),
      isDeviceRegistryAvailable: vi.fn().mockResolvedValue(false),
      findDevice: vi.fn().mockResolvedValue(null),
      logBatch: vi.fn().mockResolvedValue(undefined),
      ...overrides
    };
  }

  it("skips an already applied operation", async () => {
    const service = buildSyncService({
      syncRepository: buildSyncRepository({ findByOperationId: vi.fn().mockResolvedValue({ applied: true }) }),
      productsService: {},
      suppliersService: {},
      stockService: {},
      purchasesService: {},
      paymentsService: {}
    });

    const result = await service.processBatch(
      {
        deviceId: "device-1",
        clientVersion: "1.0.0",
        changes: [
          {
            operationId: "node-1",
            tableName: "products",
            operation: "INSERT",
            payload: { sku: "PRD-IT-001", name: "Produit", unitPrice: 1 },
            originNode: "node"
          }
        ]
      },
      actor,
      buildExecutor()
    );

    expect(result.results[0]).toMatchObject({
      operationId: "node-1",
      status: "skipped",
      reason: "already-applied"
    });
  });

  it("returns a conflict when the server version is newer", async () => {
    const saveLog = vi.fn().mockResolvedValue(undefined);
    const syncRepository = buildSyncRepository({
      findByOperationId: vi.fn().mockResolvedValue(null),
      getRecordVersion: vi.fn().mockResolvedValue({
        id: 4,
        updatedAt: "2026-04-03T12:00:00.000Z"
      }),
      saveLog
    });
    const service = buildSyncService({
      syncRepository,
      productsService: {
        update: vi.fn()
      },
      suppliersService: {},
      stockService: {},
      purchasesService: {},
      paymentsService: {}
    });

    const result = await service.processBatch(
      {
        deviceId: "device-1",
        clientVersion: "1.0.0",
        changes: [
          {
            operationId: "node-2",
            tableName: "products",
            operation: "UPDATE",
            recordId: 4,
            payload: { name: "Nom local" },
            updatedAt: "2026-04-03T10:00:00.000Z",
            originNode: "node"
          }
        ]
      },
      actor,
      buildExecutor()
    );

    expect(result.results[0]).toMatchObject({
      operationId: "node-2",
      status: "conflict",
      reason: "server-newer"
    });
    expect(saveLog).toHaveBeenCalled();
  });

  it("captures business errors as failed sync results", async () => {
    const service = buildSyncService({
      syncRepository: buildSyncRepository({
        findByOperationId: vi.fn().mockResolvedValue(null),
        getRecordVersion: vi.fn().mockResolvedValue(null)
      }),
      productsService: {},
      suppliersService: {},
      stockService: {},
      purchasesService: {},
      paymentsService: {
        create: vi.fn().mockRejectedValue(new Error("Paiement impossible"))
      }
    });

    const result = await service.processBatch(
      {
        deviceId: "device-1",
        clientVersion: "1.0.0",
        changes: [
          {
            operationId: "node-3",
            tableName: "payments",
            operation: "INSERT",
            payload: {
              reference: "PAY-2026-0001",
              purchaseId: 1,
              amount: 1000,
              method: "CASH",
              paidAt: "2026-04-03"
            },
            originNode: "node"
          }
        ]
      },
      actor,
      buildExecutor()
    );

    expect(result.results[0]).toMatchObject({
      operationId: "node-3",
      status: "failed",
      reason: "Paiement impossible"
    });
  });

  it("passes organization context to create/update/delete handlers and conflict checks", async () => {
    const productsService = {
      create: vi.fn().mockResolvedValue({}),
      update: vi.fn().mockResolvedValue({}),
      remove: vi.fn().mockResolvedValue({})
    };

    const syncRepository = buildSyncRepository({
      findByOperationId: vi.fn().mockResolvedValue(null),
      getRecordVersion: vi.fn().mockResolvedValue(null)
    });

    const service = buildSyncService({
      syncRepository,
      productsService,
      suppliersService: {},
      stockService: {},
      purchasesService: {},
      paymentsService: {}
    });

    await service.processBatch(
      {
        deviceId: "device-1",
        clientVersion: "1.0.0",
        changes: [
          {
            operationId: "node-4",
            tableName: "products",
            operation: "INSERT",
            payload: { sku: "PRD-IT-001", name: "Produit", unitPrice: 1 },
            originNode: "node"
          },
          {
            operationId: "node-5",
            tableName: "products",
            operation: "UPDATE",
            recordId: 3,
            payload: { name: "Produit modifie" },
            updatedAt: "2026-04-03T14:00:00.000Z",
            originNode: "node"
          },
          {
            operationId: "node-6",
            tableName: "products",
            operation: "DELETE",
            recordId: 3,
            payload: {},
            originNode: "node"
          }
        ]
      },
      actor,
      buildExecutor()
    );

    expect(productsService.create).toHaveBeenCalledWith(
      expect.objectContaining({ sku: "PRD-IT-001" }),
      actor,
      expect.any(Object)
    );
    expect(productsService.update).toHaveBeenCalledWith(
      3,
      actor.organizationId,
      expect.objectContaining({ name: "Produit modifie" }),
      expect.any(Object)
    );
    expect(productsService.remove).toHaveBeenCalledWith(3, actor.organizationId, expect.any(Object));
    expect(syncRepository.getRecordVersion).toHaveBeenCalledWith(
      "products",
      3,
      actor.organizationId,
      expect.any(Object)
    );
  });

  it("records sync batch metadata using device and client version", async () => {
    const syncRepository = buildSyncRepository({
      findByOperationId: vi.fn().mockResolvedValue(null),
      getRecordVersion: vi.fn().mockResolvedValue(null),
      logBatch: vi.fn().mockResolvedValue(undefined)
    });

    const service = buildSyncService({
      syncRepository,
      productsService: {
        create: vi.fn().mockResolvedValue({})
      },
      suppliersService: {},
      stockService: {},
      purchasesService: {},
      paymentsService: {}
    });

    const result = await service.processBatch(
      {
        deviceId: "device-1",
        clientVersion: "1.2.3",
        changes: [
          {
            operationId: "node-7",
            tableName: "products",
            operation: "INSERT",
            payload: { sku: "PRD-IT-001", name: "Produit", unitPrice: 1 },
            originNode: "node"
          }
        ]
      },
      actor,
      buildExecutor()
    );

    expect(result.processed).toBe(1);
    expect(syncRepository.logBatch).toHaveBeenCalledWith(
      expect.objectContaining({
        deviceId: "device-1",
        clientVersion: "1.2.3",
        payloadHash: expect.any(String),
        status: "APPLIED"
      }),
      expect.any(Object)
    );
  });
});
