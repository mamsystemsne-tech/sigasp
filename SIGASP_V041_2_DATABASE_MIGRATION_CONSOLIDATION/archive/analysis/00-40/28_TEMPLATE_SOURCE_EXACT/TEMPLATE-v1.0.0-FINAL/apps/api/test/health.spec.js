const { HealthController } = require("../src/modules/health/health.module");
describe("health", () => {
  it("returns ok", () => {
    const controller = new HealthController();
    expect(controller.check()).toEqual({ status: "ok", service: "template-api" });
  });

  it("reports database readiness", async () => {
    const controller = new HealthController({ raw: jest.fn().mockResolvedValue({ rows: [{ result: 1 }] }) });
    await expect(controller.ready()).resolves.toEqual({ status: "ready", service: "template-api", database: "ok" });
  });
});
