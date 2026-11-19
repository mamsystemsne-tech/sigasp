const knex = require("knex");
const knexConfig = require("../knexfile");
const buildAlertsRepository = require("../src/modules/alerts/repository");
const buildAlertsService = require("../src/modules/alerts/service");

describe("Alerts Module", () => {
  let db;
  let alertsRepository;
  let alertsService;

  beforeEach(async () => {
    db = knex(knexConfig.test);
    await db.migrate.latest();
    await db.seed.run();

    alertsRepository = buildAlertsRepository(db);
    alertsService = buildAlertsService({ alertsRepository });
  });

  afterEach(async () => {
    await db.destroy();
  });

  describe("Repository", () => {
    it("should create and retrieve an alert", async () => {
      const alertData = {
        organizationId: 1,
        type: "STOCK_LOW",
        title: "Stock faible",
        message: "Le stock est faible",
        priority: "HIGH",
        relatedEntityId: 1,
        relatedEntityType: "product"
      };

      const created = await alertsRepository.create(alertData);
      expect(created).toBeDefined();
      expect(created.type).toBe("STOCK_LOW");
      expect(created.title).toBe("Stock faible");

      const retrieved = await alertsRepository.findById(created.id, 1);
      expect(retrieved).toBeDefined();
      expect(retrieved.id).toBe(created.id);
    });

    it("should list alerts with filters", async () => {
      await alertsRepository.create({
        organizationId: 1,
        type: "STOCK_LOW",
        title: "Alert 1",
        message: "Message 1",
        priority: "HIGH"
      });

      await alertsRepository.create({
        organizationId: 1,
        type: "PAYMENT_DUE",
        title: "Alert 2",
        message: "Message 2",
        priority: "CRITICAL"
      });

      const allAlerts = await alertsRepository.list(1);
      expect(allAlerts.length).toBe(2);

      const stockAlerts = await alertsRepository.list(1, { type: "STOCK_LOW" });
      expect(stockAlerts.length).toBe(1);
      expect(stockAlerts[0].type).toBe("STOCK_LOW");
    });

    it("should acknowledge an alert", async () => {
      const alert = await alertsRepository.create({
        organizationId: 1,
        type: "STOCK_LOW",
        title: "Test Alert",
        message: "Test message"
      });

      const acknowledged = await alertsRepository.acknowledge(alert.id, 1, 1);
      expect(acknowledged.status).toBe("ACKNOWLEDGED");
      expect(acknowledged.acknowledgedBy).toBe(1);
    });
  });

  describe("Service", () => {
    it("should create stock alert", async () => {
      const alert = await alertsService.createStockAlert(1, 1, "Test Product", 5, 10, "STOCK_LOW");

      expect(alert.type).toBe("STOCK_LOW");
      expect(alert.priority).toBe("HIGH");
      expect(alert.relatedEntityId).toBe(1);
      expect(alert.relatedEntityType).toBe("product");
      expect(alert.metadata.currentStock).toBe(5);
      expect(alert.metadata.threshold).toBe(10);
    });

    it("should create payment alert", async () => {
      const alert = await alertsService.createPaymentAlert(1, 1, "Test Supplier", 1000, "2024-01-01");

      expect(alert.type).toBe("PAYMENT_DUE");
      expect(alert.priority).toBe("CRITICAL");
      expect(alert.relatedEntityId).toBe(1);
      expect(alert.relatedEntityType).toBe("purchase");
      expect(alert.metadata.amount).toBe(1000);
      expect(alert.metadata.supplierName).toBe("Test Supplier");
    });

    it("should throw error for non-existent alert", async () => {
      await expect(alertsService.getById(999, 1)).rejects.toThrow("Alerte introuvable");
    });
  });
});
