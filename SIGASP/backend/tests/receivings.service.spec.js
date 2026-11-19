const buildReceivingsService = require("../src/modules/receivings/service");

describe("receivings service", () => {
  it("returns pending purchases from the repository", async () => {
    const receivingsRepository = {
      listPending: vi.fn().mockResolvedValue([
        { id: 1, reference: "PUR-2026-0001", status: "PENDING" }
      ]),
      findById: vi.fn()
    };

    const service = buildReceivingsService({ receivingsRepository });
    const results = await service.listPending(1);

    expect(receivingsRepository.listPending).toHaveBeenCalledWith(1, undefined);
    expect(results).toEqual([
      { id: 1, reference: "PUR-2026-0001", status: "PENDING" }
    ]);
  });

  it("throws a 404 error when the requested reception purchase is not found", async () => {
    const receivingsRepository = {
      listPending: vi.fn(),
      findById: vi.fn().mockResolvedValue(null)
    };

    const service = buildReceivingsService({ receivingsRepository });

    await expect(service.getById(123, 1)).rejects.toMatchObject({ statusCode: 404 });
    expect(receivingsRepository.findById).toHaveBeenCalledWith(123, 1, undefined);
  });
});
