const buildPaymentsService = require("../src/modules/payments/service");

describe("payments service", () => {
  it("rejects a payment that exceeds the purchase total", async () => {
    const service = buildPaymentsService({
      paymentsRepository: {
        totalPaidForPurchase: vi.fn().mockResolvedValue(4500)
      },
      purchasesRepository: {
        findById: vi.fn().mockResolvedValue({
          id: 1,
          totalAmount: 5000
        })
      }
    });

    await expect(
      service.create(
        {
          reference: "PAY-2026-0002",
          purchaseId: 1,
          amount: 600,
          method: "CASH",
          paidAt: "2026-04-03"
        },
        1,
        {}
      )
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it("normalizes a payment reference before creation", async () => {
    const paymentsRepository = {
      totalPaidForPurchase: vi.fn().mockResolvedValue(0),
      create: vi.fn().mockResolvedValue({ id: 1, reference: "PAY-2026-0003" })
    };

    const service = buildPaymentsService({
      paymentsRepository,
      purchasesRepository: {
        findById: vi.fn().mockResolvedValue({
          id: 1,
          totalAmount: 5000
        })
      }
    });

    await service.create(
      {
        reference: "pay-2026-0003",
        purchaseId: 1,
        amount: 1000,
        method: "BANK_TRANSFER",
        paidAt: "2026-04-03"
      },
      7,
      {}
    );

    expect(paymentsRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        reference: "PAY-2026-0003",
        createdBy: 7
      }),
      undefined
    );
  });
});
