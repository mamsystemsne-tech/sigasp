const buildFinanceService = require("../src/modules/finance/service");

describe("finance service", () => {
  it("returns a complete summary with totals and cash flow", async () => {
    const financeRepository = {
      getPaymentTotals: vi.fn().mockResolvedValue({
        totalAmount: 12000,
        completedAmount: 9500,
        pendingAmount: 2500,
        cancelledAmount: 0,
        paymentsCount: 12
      }),
      getBudgetOverview: vi.fn().mockResolvedValue([
        { id: 1, name: "Budget marketing", category: "MARKETING", allocatedAmount: 10000, spentAmount: 6500, remainingAmount: 3500 },
        { id: 2, name: "Budget achat", category: "PURCHASES", allocatedAmount: 8000, spentAmount: 4200, remainingAmount: 3800 }
      ]),
      getRecentPayments: vi.fn().mockResolvedValue([
        { id: 1, reference: "PAY-2026-0001", amount: 2500, method: "CASH", status: "COMPLETED", paidAt: "2026-04-10", notes: null, createdAt: "2026-04-10T12:00:00Z" }
      ]),
      getPaymentTrend: vi.fn().mockResolvedValue([
        { month: "2026-03", total: 4500 },
        { month: "2026-04", total: 7500 }
      ])
    };

    const service = buildFinanceService({ financeRepository });
    const summary = await service.getSummary(1, { startDate: "2026-03-01", endDate: "2026-04-30" });

    expect(summary.totals.totalAmount).toBe(12000);
    expect(summary.budgetOverview).toHaveLength(2);
    expect(summary.recentPayments[0].reference).toBe("PAY-2026-0001");
    expect(summary.cashFlow).toEqual([
      { month: "2026-03", total: 4500 },
      { month: "2026-04", total: 7500 }
    ]);
  });

  it("throws when required organizationId is missing", async () => {
    const service = buildFinanceService({
      financeRepository: {
        getPaymentTotals: vi.fn(),
        getBudgetOverview: vi.fn(),
        getRecentPayments: vi.fn(),
        getPaymentTrend: vi.fn()
      }
    });

    await expect(service.getSummary(null, {})).rejects.toMatchObject({ statusCode: 400 });
  });

  it("returns financial metrics", async () => {
    const financeRepository = {
      getFinancialMetrics: vi.fn().mockResolvedValue({
        revenue: 50000,
        expense: 35000,
        profit: 15000,
        profitMargin: 30,
        totalBudget: 100000,
        totalSpent: 65000,
        budgetUtilization: 65,
        budgetRemaining: 35000,
        period: { startDate: "2026-01-01", endDate: "2026-12-31" }
      })
    };

    const service = buildFinanceService({ financeRepository });
    const metrics = await service.getMetrics(1);

    expect(metrics.revenue).toBe(50000);
    expect(metrics.profit).toBe(15000);
    expect(metrics.profitMargin).toBe(30);
    expect(metrics.budgetUtilization).toBe(65);
    expect(metrics.generatedAt).toBeDefined();
  });

  it("returns cash flow projection", async () => {
    const financeRepository = {
      getCashFlowProjection: vi.fn().mockResolvedValue([
        { month: "2026-05", incoming: 15000, outgoing: 12000, net: 3000 },
        { month: "2026-06", incoming: 16000, outgoing: 13000, net: 3000 },
        { month: "2026-07", incoming: 17000, outgoing: 14000, net: 3000 }
      ])
    };

    const service = buildFinanceService({ financeRepository });
    const result = await service.getCashFlowProjection(1, { months: 3 });

    expect(result.projection).toHaveLength(3);
    expect(result.months).toBe(3);
    expect(result.projection[0].net).toBe(3000);
    expect(result.generatedAt).toBeDefined();
  });

  it("returns financial alerts", async () => {
    const financeRepository = {
      getFinancialAlerts: vi.fn().mockResolvedValue([
        {
          title: "Budget dépassé",
          message: "Le budget marketing a dépassé 90% de son allocation",
          severity: "HIGH"
        },
        {
          title: "Paiement en retard",
          message: "3 paiements sont en retard de plus de 30 jours",
          severity: "MEDIUM"
        }
      ])
    };

    const service = buildFinanceService({ financeRepository });
    const result = await service.getAlerts(1);

    expect(result.alerts).toHaveLength(2);
    expect(result.count).toBe(2);
    expect(result.alerts[0].severity).toBe("HIGH");
    expect(result.generatedAt).toBeDefined();
  });
});
