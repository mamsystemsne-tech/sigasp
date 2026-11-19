const buildPurchasesService = require("../src/modules/purchases/service");

describe("purchases service", () => {
  it("normalizes the purchase reference before creation", async () => {
    const purchasesRepository = {
      create: vi.fn().mockResolvedValue({ id: 1, reference: "PUR-2026-0002" })
    };

    const service = buildPurchasesService({
      purchasesRepository,
      suppliersRepository: {
        findById: vi.fn().mockResolvedValue({ id: 4 })
      },
      productsRepository: {
        findById: vi.fn().mockResolvedValue({ id: 2 })
      },
      stockRepository: {}
    });

    await service.create(
      {
        reference: "pur-2026-0002",
        supplierId: 4,
        expectedDate: "2026-04-30",
        items: [
          {
            productId: 2,
            quantity: 3,
            unitPrice: 1250
          }
        ]
      },
      9,
      {}
    );

    expect(purchasesRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        reference: "PUR-2026-0002",
        totalAmount: 3750,
        createdBy: 9
      }),
      undefined
    );
  });

  it("blocks deletion when the purchase is no longer pending", async () => {
    const service = buildPurchasesService({
      purchasesRepository: {
        findById: vi.fn().mockResolvedValue({
          id: 1,
          status: "RECEIVED"
        })
      },
      suppliersRepository: {},
      productsRepository: {},
      stockRepository: {}
    });

    await expect(service.remove(1, {})).rejects.toMatchObject({ statusCode: 400 });
  });
});
