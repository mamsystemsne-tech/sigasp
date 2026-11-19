const buildStockService = require("../src/modules/stock/service");

describe("stock service", () => {
  it("blocks outgoing stock when quantity is insufficient", async () => {
    const service = buildStockService({
      stockRepository: {
        getCurrentStock: vi.fn().mockResolvedValue(2)
      },
      productsRepository: {
        findById: vi.fn().mockResolvedValue({ id: 1, sku: "PRD-1" })
      }
    });

    await expect(
      service.create(
        {
          productId: 1,
          operation: "OUT",
          quantity: 5,
          reason: "Sortie"
        },
        1,
        {}
      )
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});
