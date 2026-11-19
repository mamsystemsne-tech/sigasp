const { DashboardRepository } = require("../src/modules/dashboard/dashboard.module");

describe("DashboardRepository", () => {
  it("falls back to zero values when the aggregate summary is unavailable", async () => {
    const db = {
      invoices: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        sum: jest.fn().mockReturnThis(),
        first: jest.fn().mockResolvedValue(undefined)
      }),
      products: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis()
      }),
      contacts: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis()
      })
    };

    const repo = new DashboardRepository(db);
    repo.summary = jest.fn().mockResolvedValue(undefined);

    await expect(repo.v2("user-123")).resolves.toMatchObject({
      summary: { invoiceTotal: 0, unreadMessages: 0, contacts: 0, upcomingEvents: 0 },
      salesStatus: { paid: 0, pending: 0 }
    });
  });
});
