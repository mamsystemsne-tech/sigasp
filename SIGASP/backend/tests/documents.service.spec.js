const knex = require("knex");
const knexConfig = require("../knexfile");
const buildDocumentsRepository = require("../src/modules/documents/repository");
const buildDocumentsService = require("../src/modules/documents/service");

describe("Documents Module", () => {
  let db;
  let documentsRepository;
  let documentsService;

  beforeEach(async () => {
    db = knex(knexConfig.test);
    await db.migrate.latest();
    await db.seed.run();

    documentsRepository = buildDocumentsRepository(db);
    documentsService = buildDocumentsService({ documentsRepository });
  });

  afterEach(async () => {
    await db.destroy();
  });

  describe("Repository", () => {
    it("should create and retrieve a document", async () => {
      const docData = {
        organizationId: 1,
        name: "test-document.pdf",
        originalName: "original.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1024,
        filePath: "/uploads/test.pdf",
        type: "INVOICE",
        linkedModule: "purchases",
        linkedEntityId: 1,
        description: "Test document",
        uploadedBy: 1
      };

      const created = await documentsRepository.create(docData);
      expect(created).toBeDefined();
      expect(created.name).toBe("test-document.pdf");
      expect(created.type).toBe("INVOICE");

      const retrieved = await documentsRepository.findById(created.id, 1);
      expect(retrieved).toBeDefined();
      expect(retrieved.id).toBe(created.id);
    });

    it("should list documents with filters", async () => {
      await documentsRepository.create({
        organizationId: 1,
        name: "invoice1.pdf",
        originalName: "inv1.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1024,
        filePath: "/uploads/inv1.pdf",
        type: "INVOICE",
        linkedModule: "purchases",
        linkedEntityId: 1,
        uploadedBy: 1
      });

      await documentsRepository.create({
        organizationId: 1,
        name: "receipt1.pdf",
        originalName: "rec1.pdf",
        mimeType: "application/pdf",
        sizeBytes: 2048,
        filePath: "/uploads/rec1.pdf",
        type: "RECEIPT",
        linkedModule: "payments",
        linkedEntityId: 1,
        uploadedBy: 1
      });

      const allDocs = await documentsRepository.list(1);
      expect(allDocs.length).toBe(2);

      const invoices = await documentsRepository.list(1, { type: "INVOICE" });
      expect(invoices.length).toBe(1);
      expect(invoices[0].type).toBe("INVOICE");

      const purchaseDocs = await documentsRepository.findByEntity(1, "purchases", 1);
      expect(purchaseDocs.length).toBe(1);
      expect(purchaseDocs[0].linkedModule).toBe("purchases");
    });
  });

  describe("Service", () => {
    it("should create invoice document", async () => {
      const fileData = {
        name: "invoice.pdf",
        originalName: "invoice.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1024,
        filePath: "/uploads/invoice.pdf"
      };

      const doc = await documentsService.createInvoice(1, 1, fileData, 1);

      expect(doc.type).toBe("INVOICE");
      expect(doc.linkedModule).toBe("purchases");
      expect(doc.linkedEntityId).toBe(1);
      expect(doc.uploadedBy).toBe(1);
    });

    it("should create receipt document", async () => {
      const fileData = {
        name: "receipt.pdf",
        originalName: "receipt.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1024,
        filePath: "/uploads/receipt.pdf"
      };

      const doc = await documentsService.createReceipt(1, 1, fileData, 1);

      expect(doc.type).toBe("RECEIPT");
      expect(doc.linkedModule).toBe("payments");
      expect(doc.linkedEntityId).toBe(1);
      expect(doc.uploadedBy).toBe(1);
    });

    it("should throw error for non-existent document", async () => {
      await expect(documentsService.getById(999, 1)).rejects.toThrow("Document introuvable");
    });
  });
});
