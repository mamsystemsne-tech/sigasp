require('reflect-metadata');
const knexFactory = require('knex');
const { randomUUID } = require('node:crypto');
const migrationConfig = require('../knexfile');
const { createKnexEnvironments, parseEnvironment } = require('../src/config/environment');
const { TransactionService } = require('../src/database/transaction.service');
const { StockRepository } = require('../src/modules/stock/stock.repository');
const { StockService } = require('../src/modules/stock/stock.service');
const { LotsRepository } = require('../src/modules/lots/lots.repository');
const { LotsService } = require('../src/modules/lots/lots.service');
const { ProcurementRepository } = require('../src/modules/procurement/procurement.repository');
const { ProcurementService } = require('../src/modules/procurement/procurement.service');
const { WorkflowRepository } = require('../src/modules/workflow/workflow.repository');
const { WorkflowService } = require('../src/modules/workflow/workflow.service');
const enabled = process.env.RUN_PG_INTEGRATION === 'true';

describe.skipIf(!enabled)('PostgreSQL Procurement integration', () => {
  let migrationDb;
  let runtimeDb;
  let transactionService;
  let procurementService;
  let stockService;
  let lotsService;
  let workflowService;
  let tenantId;
  let requesterId;
  let approverId;
  let productId;
  let requestId;
  let firstSupplierId;
  let secondSupplierId;
  let firstQuoteId;
  let secondQuoteId;
  let firstRequestLineId;
  let secondRequestLineId;
  let approvalDefinitionId;
  let locationId;

  beforeAll(async () => {
    migrationDb = knexFactory(migrationConfig.test);
    const env = parseEnvironment(process.env);
    runtimeDb = knexFactory(createKnexEnvironments(env, 'runtime').test);
    await migrationDb.migrate.latest();
    transactionService = new TransactionService(runtimeDb);
    stockService = new StockService(
      new StockRepository(runtimeDb),
      transactionService,
    );
    lotsService = new LotsService(
      new LotsRepository(runtimeDb),
      transactionService,
    );
    workflowService = new WorkflowService(
      new WorkflowRepository(runtimeDb),
      transactionService,
    );
    procurementService = new ProcurementService(
      new ProcurementRepository(runtimeDb),
      transactionService,
      workflowService,
      stockService,
    );

    const [tenant] = await migrationDb('tenants')
      .insert({ code: `PROCUREMENT-${randomUUID()}`, name: 'Procurement integration test' })
      .returning(['id']);
    tenantId = tenant.id;
    const warehouse = await stockService.createWarehouse(tenantId, null, {
      code: 'main',
      name: 'Dépôt principal',
    });
    const location = await stockService.createLocation(tenantId, null, {
      warehouseId: warehouse.id,
      code: 'receiving',
      name: 'Réception',
    });
    locationId = location.id;

    const users = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      const created = await trx('users')
        .insert([
          {
            tenant_id: tenantId,
            email: `requester-${randomUUID()}@example.test`,
            password_hash: 'integration-only',
            display_name: 'Procurement Requester',
          },
          {
            tenant_id: tenantId,
            email: `approver-${randomUUID()}@example.test`,
            password_hash: 'integration-only',
            display_name: 'Procurement Approver',
          },
        ])
        .returning(['id']);
      await trx('user_roles').insert({
        tenant_id: tenantId,
        user_id: created[1].id,
        role_code: 'PROCUREMENT_MANAGER',
        assigned_by: created[0].id,
      });
      const [product] = await trx('products')
        .insert({
          tenant_id: tenantId,
          sku: `PROC-${randomUUID()}`,
          name: 'Produit de demande',
          description: '',
          unit: 'unit',
          is_active: true,
          metadata: {},
          created_by: created[0].id,
        })
        .returning(['id']);
      productId = product.id;
      return created;
    });
    [requesterId, approverId] = users.map((user) => user.id);
  });

  afterAll(async () => {
    if (runtimeDb) await runtimeDb.destroy();
    if (migrationDb) await migrationDb.destroy();
  });

  it('approves, awards, receives into stock, and matches an invoice end to end', async () => {
    const definition = await workflowService.createDefinition(tenantId, requesterId, {
      code: `PROC-APPROVAL-${randomUUID()}`,
      name: 'Approbation demande achat',
      subjectType: 'purchase_request',
      initialState: 'pending',
      transitions: [{
        fromState: 'pending',
        toState: 'approved',
        requiredPermission: 'workflow:approve',
        requiresDifferentActor: true,
      }],
    });
    approvalDefinitionId = definition.id;

    const requestPayload = {
      code: `PR-${randomUUID()}`,
      title: 'Fournitures de bureau',
      description: 'Demande de test',
      currency: 'eur',
      idempotencyKey: randomUUID(),
      approvalDefinitionId,
      lines: [
        {
          productId,
          description: 'Article catalogue',
          quantity: '2',
          unit: 'unit',
          estimatedUnitPrice: '12.5',
        },
        {
          description: 'Article hors catalogue',
          quantity: '1.5',
          unit: 'box',
        },
      ],
    };
    const request = await procurementService.createRequest(
      tenantId,
      requesterId,
      requestPayload,
    );
    requestId = request.id;
    [firstRequestLineId, secondRequestLineId] = request.lines.map((line) => line.id);
    expect(request).toMatchObject({
      status: 'open',
      currency: 'EUR',
      approvalDefinitionId,
      approvalState: 'pending',
    });
    expect(request.lines.map((line) => line.quantity)).toEqual(['2.000', '1.500']);
    expect((await procurementService.createRequest(
      tenantId,
      requesterId,
      requestPayload,
    )).id).toBe(request.id);
    await expect(procurementService.createRequest(tenantId, requesterId, {
      ...requestPayload,
      lines: requestPayload.lines.map((line, index) => (
        index === 0 ? { ...line, quantity: '3' } : line
      )),
    })).rejects.toMatchObject({ response: { code: 'IDEMPOTENCY_KEY_REUSED' } });

    const [firstSupplier, secondSupplier] = await Promise.all([
      procurementService.createSupplier(tenantId, requesterId, {
        code: `SUP-${randomUUID()}`,
        name: 'Fournisseur Alpha',
      }),
      procurementService.createSupplier(tenantId, requesterId, {
        code: `SUP-${randomUUID()}`,
        name: 'Fournisseur Beta',
      }),
    ]);
    firstSupplierId = firstSupplier.id;
    secondSupplierId = secondSupplier.id;

    const firstQuotePayload = {
      supplierId: firstSupplierId,
      quoteReference: `OFFRE-A-${randomUUID()}`,
      currency: 'EUR',
      deliveryDays: 8,
      idempotencyKey: randomUUID(),
      lines: [
        { requestLineId: firstRequestLineId, unitPrice: '12.5' },
        { requestLineId: secondRequestLineId, unitPrice: '400' },
      ],
    };
    await expect(procurementService.createQuote(
      tenantId,
      requesterId,
      requestId,
      { ...firstQuotePayload, lines: firstQuotePayload.lines.slice(0, 1) },
    )).rejects.toMatchObject({ response: { code: 'PROCUREMENT_QUOTE_LINES_INCOMPLETE' } });
    const firstQuote = await procurementService.createQuote(
      tenantId,
      requesterId,
      requestId,
      firstQuotePayload,
    );
    firstQuoteId = firstQuote.id;
    expect((await procurementService.createQuote(
      tenantId,
      requesterId,
      requestId,
      firstQuotePayload,
    )).id).toBe(firstQuoteId);

    const secondQuote = await procurementService.createQuote(
      tenantId,
      requesterId,
      requestId,
      {
        supplierId: secondSupplierId,
        quoteReference: `OFFRE-B-${randomUUID()}`,
        currency: 'EUR',
        deliveryDays: 9,
        idempotencyKey: randomUUID(),
        lines: [
          { requestLineId: firstRequestLineId, unitPrice: '10.5' },
          { requestLineId: secondRequestLineId, unitPrice: '350' },
        ],
      },
    );
    secondQuoteId = secondQuote.id;

    const comparison = await procurementService.getQuoteComparison(tenantId, requestId);
    expect(comparison.quotes).toHaveLength(2);
    expect(comparison.quotes.find((quote) => quote.id === firstQuoteId).totalAmount)
      .toBe('625.0000000');
    expect(comparison.quotes.find((quote) => quote.id === secondQuoteId).totalAmount)
      .toBe('546.0000000');

    const award = {
      quoteId: secondQuoteId,
      idempotencyKey: randomUUID(),
    };
    await expect(procurementService.awardQuote(
      tenantId,
      requesterId,
      requestId,
      award,
    )).rejects.toMatchObject({ response: { code: 'PROCUREMENT_APPROVAL_REQUIRED' } });
    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('purchase_requests')
        .where({ tenant_id: tenantId, id: requestId })
        .update({
          status: 'awarded',
          awarded_quote_id: secondQuoteId,
          award_idempotency_key: randomUUID(),
        });
    })).rejects.toThrow(/purchase request approval required/);
    await expect(workflowService.transitionInstance(
      tenantId,
      requesterId,
      request.approvalInstanceId,
      {
        toState: 'approved',
        reason: 'Auto-approbation interdite',
        idempotencyKey: randomUUID(),
      },
    )).rejects.toMatchObject({ response: { code: 'WORKFLOW_SEPARATION_OF_DUTIES' } });
    await workflowService.transitionInstance(tenantId, approverId, request.approvalInstanceId, {
      toState: 'approved',
      reason: 'Demande vérifiée',
      idempotencyKey: randomUUID(),
    });

    const [awarded, replay] = await Promise.all([
      procurementService.awardQuote(tenantId, approverId, requestId, award),
      procurementService.awardQuote(tenantId, approverId, requestId, award),
    ]);
    expect(awarded.status).toBe('awarded');
    expect(awarded.awardedQuoteId).toBe(secondQuoteId);
    expect(replay.awardedQuoteId).toBe(secondQuoteId);
    const afterAward = await procurementService.getQuoteComparison(tenantId, requestId);
    expect(afterAward.quotes.find((quote) => quote.id === secondQuoteId).status).toBe('awarded');
    expect(afterAward.quotes.find((quote) => quote.id === firstQuoteId).status).toBe('rejected');

    const awardedRequest = await procurementService.getRequest(tenantId, requestId);
    const purchaseOrderId = awardedRequest.purchaseOrderId;
    expect(purchaseOrderId).toBeTruthy();
    const purchaseOrder = await procurementService.getPurchaseOrder(tenantId, purchaseOrderId);
    expect(purchaseOrder).toMatchObject({
      quoteId: secondQuoteId,
      supplierId: secondSupplierId,
      currency: 'EUR',
      totalAmount: '546.00',
    });
    expect(purchaseOrder.lines).toHaveLength(2);
    expect((await procurementService.listPurchaseOrders(tenantId)).totalItems).toBe(1);
    const orderLineByRequestLine = new Map(
      purchaseOrder.lines.map((line) => [line.requestLineId, line]),
    );
    const firstOrderLine = orderLineByRequestLine.get(firstRequestLineId);
    const secondOrderLine = orderLineByRequestLine.get(secondRequestLineId);

    const firstReceiptPayload = {
      receiptNumber: `REC-${randomUUID()}`,
      receivedOn: '2026-11-14',
      idempotencyKey: randomUUID(),
      lines: [
        {
          purchaseOrderLineId: firstOrderLine.id,
          quantityReceived: '1',
          locationId,
        },
        { purchaseOrderLineId: secondOrderLine.id, quantityReceived: '1.5' },
      ],
    };
    const firstReceipt = await procurementService.createReceipt(
      tenantId,
      requesterId,
      purchaseOrderId,
      firstReceiptPayload,
    );
    expect((await procurementService.createReceipt(
      tenantId,
      requesterId,
      purchaseOrderId,
      firstReceiptPayload,
    )).id).toBe(firstReceipt.id);
    expect(firstReceipt.lines).toEqual(expect.arrayContaining([
      expect.objectContaining({
        purchaseOrderLineId: firstOrderLine.id,
        stockEntryId: expect.any(String),
        locationId,
        lotId: null,
      }),
      expect.objectContaining({
        purchaseOrderLineId: secondOrderLine.id,
        stockEntryId: null,
        locationId: null,
        lotId: null,
      }),
    ]));
    expect(await stockService.getCurrentStock(
      tenantId,
      productId,
      locationId,
    )).toBe(1);
    await expect(procurementService.createReceipt(
      tenantId,
      requesterId,
      purchaseOrderId,
      {
        ...firstReceiptPayload,
        lines: firstReceiptPayload.lines.map((line) => (
          line.purchaseOrderLineId === firstOrderLine.id
            ? { ...line, locationId: randomUUID() }
            : line
        )),
      },
    )).rejects.toMatchObject({
      response: { code: 'IDEMPOTENCY_KEY_REUSED' },
    });
    await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      await trx('products').where({ tenant_id: tenantId, id: productId })
        .update({ unit: 'box' });
    });
    try {
      await expect(procurementService.createReceipt(
        tenantId,
        requesterId,
        purchaseOrderId,
        {
          receiptNumber: `REC-UNIT-${randomUUID()}`,
          receivedOn: '2026-11-14',
          idempotencyKey: randomUUID(),
          lines: [{
            purchaseOrderLineId: firstOrderLine.id,
            quantityReceived: '1',
            locationId,
          }],
        },
      )).rejects.toMatchObject({
        response: { code: 'PRODUCT_UNIT_MISMATCH' },
      });
    } finally {
      await migrationDb.transaction(async (trx) => {
        await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
        await trx('products').where({ tenant_id: tenantId, id: productId })
          .update({ unit: 'unit' });
      });
    }
    const virtualLocation = await runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return new StockRepository(runtimeDb).ensureUnallocatedLocation(tenantId, trx);
    });
    await expect(procurementService.createReceipt(
      tenantId,
      requesterId,
      purchaseOrderId,
      {
        receiptNumber: `REC-VIRTUAL-${randomUUID()}`,
        receivedOn: '2026-11-14',
        idempotencyKey: randomUUID(),
        lines: [{
          purchaseOrderLineId: firstOrderLine.id,
          quantityReceived: '1',
          locationId: virtualLocation.id,
        }],
      },
    )).rejects.toMatchObject({
      response: { code: 'PHYSICAL_LOCATION_REQUIRED' },
    });
    await expect(procurementService.createReceipt(
      tenantId,
      requesterId,
      purchaseOrderId,
      {
        receiptNumber: `REC-FRACTIONAL-${randomUUID()}`,
        receivedOn: '2026-11-14',
        idempotencyKey: randomUUID(),
        lines: [{
          purchaseOrderLineId: firstOrderLine.id,
          quantityReceived: '0.001',
          locationId,
        }],
      },
    )).rejects.toMatchObject({
      response: { code: 'PROCUREMENT_STOCK_QUANTITY_NOT_INTEGER' },
    });
    await expect(procurementService.createReceipt(
      tenantId,
      requesterId,
      purchaseOrderId,
      {
        receiptNumber: `REC-ROLLBACK-${randomUUID()}`,
        receivedOn: '2026-11-14',
        idempotencyKey: randomUUID(),
        lines: [{
          purchaseOrderLineId: firstOrderLine.id,
          quantityReceived: '1',
          locationId: randomUUID(),
        }],
      },
    )).rejects.toMatchObject({
      response: { code: 'LOCATION_NOT_FOUND' },
    });
    expect((await procurementService.listReceipts(tenantId, {
      purchaseOrderId,
    })).totalItems).toBe(1);
    expect(await stockService.getCurrentStock(
      tenantId,
      productId,
      locationId,
    )).toBe(1);
    expect((await procurementService.listReceipts(tenantId)).totalItems).toBe(1);
    await expect(procurementService.createReceipt(
      tenantId,
      requesterId,
      purchaseOrderId,
      {
        receiptNumber: `REC-${randomUUID()}`,
        receivedOn: '2026-11-14',
        idempotencyKey: randomUUID(),
        lines: [{ purchaseOrderLineId: firstOrderLine.id, quantityReceived: '1.001' }],
      },
    )).rejects.toMatchObject({
      response: { code: 'PROCUREMENT_RECEIPT_EXCEEDS_ORDER' },
    });
    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      const [receipt] = await trx('purchase_receipts')
        .insert({
          tenant_id: tenantId,
          purchase_order_id: purchaseOrderId,
          receipt_number: `REC-DB-${randomUUID()}`,
          received_on: '2026-11-14',
          idempotency_key: randomUUID(),
          created_by: requesterId,
        })
        .returning(['id']);
      return trx('purchase_receipt_lines').insert({
        tenant_id: tenantId,
        receipt_id: receipt.id,
        purchase_order_id: purchaseOrderId,
        purchase_order_line_id: firstOrderLine.id,
        quantity_received: '2.001',
      });
    })).rejects.toThrow(/received quantity exceeds purchase order quantity/);
    const competingReceipts = await Promise.allSettled([1, 2].map(() => (
      procurementService.createReceipt(tenantId, requesterId, purchaseOrderId, {
        receiptNumber: `REC-${randomUUID()}`,
        receivedOn: '2026-11-14',
        idempotencyKey: randomUUID(),
        lines: [{
          purchaseOrderLineId: firstOrderLine.id,
          quantityReceived: '1',
          locationId,
        }],
      })
    )));
    const successfulReceipts = competingReceipts.filter((result) => result.status === 'fulfilled');
    expect(successfulReceipts).toHaveLength(1);
    expect(competingReceipts.filter((result) => result.status === 'rejected')[0].reason)
      .toMatchObject({ response: { code: 'PROCUREMENT_RECEIPT_EXCEEDS_ORDER' } });
    const secondReceipt = successfulReceipts[0].value;
    expect(secondReceipt.lines[0].quantityReceived).toBe('1.000');

    const invoiceDate = '2026-11-14';
    const exactInvoice = await procurementService.createSupplierInvoice(
      tenantId,
      requesterId,
      {
        purchaseOrderId,
        invoiceNumber: `INV-${randomUUID()}`,
        invoiceDate,
        currency: 'EUR',
        idempotencyKey: randomUUID(),
        lines: [
          { purchaseOrderLineId: secondOrderLine.id, quantityInvoiced: '0.5', unitPrice: '350' },
        ],
      },
    );
    expect(exactInvoice).toMatchObject({ status: 'matched', totalAmount: '175.00' });
    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      const [invoice] = await trx('supplier_invoices')
        .insert({
          tenant_id: tenantId,
          purchase_order_id: purchaseOrderId,
          supplier_id: secondSupplierId,
          invoice_number: `INV-DB-${randomUUID()}`,
          invoice_date: invoiceDate,
          currency: 'EUR',
          total_amount: '99.99',
          status: 'matched',
          idempotency_key: randomUUID(),
          created_by: requesterId,
        })
        .returning(['id']);
      return trx('supplier_invoice_lines').insert({
        tenant_id: tenantId,
        invoice_id: invoice.id,
        purchase_order_id: purchaseOrderId,
        purchase_order_line_id: secondOrderLine.id,
        quantity_invoiced: '0.500',
        unit_price: '350.0000',
        line_amount: '99.99',
      });
    })).rejects.toThrow(/supplier_invoice_lines_amount_matches_price/);
    expect((await procurementService.createSupplierInvoice(
      tenantId,
      requesterId,
      {
        purchaseOrderId,
        invoiceNumber: exactInvoice.invoiceNumber,
        invoiceDate,
        currency: 'EUR',
        idempotencyKey: exactInvoice.idempotencyKey,
        lines: [
          { purchaseOrderLineId: secondOrderLine.id, quantityInvoiced: '0.5', unitPrice: '350' },
        ],
      },
    )).id).toBe(exactInvoice.id);
    await expect(procurementService.createSupplierInvoice(
      tenantId,
      requesterId,
      {
        purchaseOrderId,
        invoiceNumber: `INV-${randomUUID()}`,
        invoiceDate,
        currency: 'USD',
        idempotencyKey: randomUUID(),
        lines: [
          { purchaseOrderLineId: firstOrderLine.id, quantityInvoiced: '0.5', unitPrice: '10.5' },
        ],
      },
    )).rejects.toMatchObject({
      response: { code: 'PROCUREMENT_INVOICE_CURRENCY_MISMATCH' },
    });

    const invoiceApprovalDefinition = await workflowService.createDefinition(
      tenantId,
      requesterId,
      {
        code: `INVOICE-APPROVAL-${randomUUID()}`,
        name: 'Approbation écart facture',
        subjectType: 'SUPPLIER_INVOICE',
        initialState: 'pending',
        transitions: [{
          fromState: 'pending',
          toState: 'approved',
          requiredPermission: 'workflow:approve',
          requiresDifferentActor: true,
        }],
      },
    );
    const exceptionInvoice = await procurementService.createSupplierInvoice(
      tenantId,
      requesterId,
      {
        purchaseOrderId,
        invoiceNumber: `INV-${randomUUID()}`,
        invoiceDate,
        currency: 'EUR',
        idempotencyKey: randomUUID(),
        exceptionApprovalDefinitionId: invoiceApprovalDefinition.id,
        lines: [
          { purchaseOrderLineId: firstOrderLine.id, quantityInvoiced: '0.5', unitPrice: '10.6' },
        ],
      },
    );
    expect(exceptionInvoice).toMatchObject({
      status: 'exception_pending',
      totalAmount: '5.30',
      exceptionApprovalState: 'pending',
    });
    await expect(procurementService.acceptSupplierInvoiceException(
      tenantId,
      requesterId,
      exceptionInvoice.id,
    )).rejects.toMatchObject({
      response: { code: 'PROCUREMENT_INVOICE_APPROVAL_REQUIRED' },
    });
    await workflowService.transitionInstance(
      tenantId,
      approverId,
      exceptionInvoice.exceptionApprovalInstanceId,
      {
        toState: 'approved',
        reason: 'Écart de prix approuvé',
        idempotencyKey: randomUUID(),
      },
    );
    const acceptedInvoice = await procurementService.acceptSupplierInvoiceException(
      tenantId,
      requesterId,
      exceptionInvoice.id,
    );
    expect(acceptedInvoice.status).toBe('exception_accepted');
    expect((await procurementService.acceptSupplierInvoiceException(
      tenantId,
      requesterId,
      exceptionInvoice.id,
    )).status).toBe('exception_accepted');

    const quantityException = await procurementService.createSupplierInvoice(
      tenantId,
      requesterId,
      {
        purchaseOrderId,
        invoiceNumber: `INV-${randomUUID()}`,
        invoiceDate,
        currency: 'EUR',
        idempotencyKey: randomUUID(),
        exceptionApprovalDefinitionId: invoiceApprovalDefinition.id,
        lines: [
          { purchaseOrderLineId: firstOrderLine.id, quantityInvoiced: '2', unitPrice: '10.5' },
        ],
      },
    );
    expect(quantityException.status).toBe('exception_pending');
    await expect(procurementService.createSupplierInvoice(
      tenantId,
      requesterId,
      {
        purchaseOrderId,
        invoiceNumber: `INV-${randomUUID()}`,
        invoiceDate,
        currency: 'EUR',
        idempotencyKey: randomUUID(),
        lines: [
          { purchaseOrderLineId: firstOrderLine.id, quantityInvoiced: '1.501', unitPrice: '10.5' },
        ],
      },
    )).rejects.toMatchObject({
      response: { code: 'PROCUREMENT_INVOICE_EXCEPTION_WORKFLOW_REQUIRED' },
    });
    expect((await procurementService.listSupplierInvoices(tenantId)).totalItems).toBe(3);

    const audits = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('audit_logs')
        .where({ tenant_id: tenantId })
        .where(function matchProcurementAuditEntities() {
          this.whereIn('entity_id', [requestId, firstQuoteId, secondQuoteId])
            .orWhereIn('entity_id', [
              purchaseOrderId,
              firstReceipt.id,
              secondReceipt.id,
              exactInvoice.id,
              exceptionInvoice.id,
            ]);
        })
        .select('action');
    });
    expect(audits.map((audit) => audit.action)).toEqual(expect.arrayContaining([
      'procurement.invoice.exception_accepted',
      'procurement.invoice.exception_pending',
      'procurement.invoice.matched',
      'procurement.order.issued',
      'procurement.quote.awarded',
      'procurement.quote.created',
      'procurement.quote.created',
      'procurement.receipt.recorded',
      'procurement.receipt.recorded',
      'procurement.request.awarded',
      'procurement.request.created',
    ]));

    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('purchase_request_lines')
        .where({ tenant_id: tenantId, request_id: requestId })
        .update({ quantity: '99' });
    })).rejects.toThrow(/procurement lines are immutable/);
    const [otherTenant] = await migrationDb('tenants')
      .insert({ code: `PROC-OTHER-${randomUUID()}`, name: 'Other procurement tenant' })
      .returning(['id']);
    await expect(procurementService.getRequest(otherTenant.id, requestId))
      .rejects.toMatchObject({ response: { code: 'PROCUREMENT_REQUEST_NOT_FOUND' } });
    await expect(procurementService.getPurchaseOrder(otherTenant.id, purchaseOrderId))
      .rejects.toMatchObject({ response: { code: 'PROCUREMENT_ORDER_NOT_FOUND' } });
  });

  it('rolls back a request when its approval definition is invalid', async () => {
    const code = `PR-ROLLBACK-${randomUUID()}`;
    await expect(procurementService.createRequest(tenantId, requesterId, {
      code,
      title: 'Rollback test',
      idempotencyKey: randomUUID(),
      approvalDefinitionId: randomUUID(),
      lines: [{ description: 'Item', quantity: '1' }],
    })).rejects.toMatchObject({
      response: { code: 'WORKFLOW_DEFINITION_NOT_FOUND' },
    });
    const found = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('purchase_requests').where({ tenant_id: tenantId, code }).first();
    });
    expect(found).toBeUndefined();
  });

  it('links a lot-tracked Procurement receipt to its Stock movement atomically', async () => {
    const product = await stockService.createProduct(tenantId, requesterId, {
      sku: `PROC-LOT-${randomUUID()}`,
      name: 'Produit suivi par lot',
      unit: 'unit',
      lotTrackingEnabled: true,
      expiryTrackingEnabled: true,
    });
    const supplier = await procurementService.createSupplier(tenantId, requesterId, {
      code: `SUP-LOT-${randomUUID()}`,
      name: 'Fournisseur lots',
    });
    const request = await procurementService.createRequest(tenantId, requesterId, {
      code: `PR-LOT-${randomUUID()}`,
      title: 'Approvisionnement suivi par lot',
      currency: 'EUR',
      idempotencyKey: randomUUID(),
      lines: [{
        productId: product.id,
        description: 'Produit suivi par lot',
        quantity: '2',
        unit: 'unit',
      }],
    });
    const quote = await procurementService.createQuote(
      tenantId,
      requesterId,
      request.id,
      {
        supplierId: supplier.id,
        quoteReference: `OFFRE-LOT-${randomUUID()}`,
        currency: 'EUR',
        deliveryDays: 4,
        idempotencyKey: randomUUID(),
        lines: [{
          requestLineId: request.lines[0].id,
          unitPrice: '10',
        }],
      },
    );
    await procurementService.awardQuote(
      tenantId,
      requesterId,
      request.id,
      { quoteId: quote.id, idempotencyKey: randomUUID() },
    );
    const awardedRequest = await procurementService.getRequest(tenantId, request.id);
    const order = await procurementService.getPurchaseOrder(
      tenantId,
      awardedRequest.purchaseOrderId,
    );
    const lot = await lotsService.createLot(tenantId, requesterId, {
      productId: product.id,
      lotNumber: `LOT-${randomUUID()}`,
      expiresOn: '2030-01-01',
      idempotencyKey: randomUUID(),
    });
    const receiptPayload = {
      receiptNumber: `REC-LOT-${randomUUID()}`,
      receivedOn: '2026-11-19',
      idempotencyKey: randomUUID(),
      lines: [{
        purchaseOrderLineId: order.lines[0].id,
        quantityReceived: '1',
        locationId,
        lotId: lot.id,
      }],
    };
    const receipt = await procurementService.createReceipt(
      tenantId,
      requesterId,
      order.id,
      receiptPayload,
    );

    expect(receipt.lines[0]).toMatchObject({
      stockEntryId: expect.any(String),
      locationId,
      lotId: lot.id,
      quantityReceived: '1.000',
    });
    expect(await lotsService.getLotBalance(tenantId, lot.id, locationId))
      .toMatchObject({ balance: 1 });
    const replay = await procurementService.createReceipt(
      tenantId,
      requesterId,
      order.id,
      receiptPayload,
    );
    expect(replay.lines[0].stockEntryId).toBe(receipt.lines[0].stockEntryId);
    expect(await stockService.getCurrentStock(tenantId, product.id, locationId, lot.id))
      .toBe(1);

    await expect(procurementService.createReceipt(
      tenantId,
      requesterId,
      order.id,
      {
        receiptNumber: `REC-LOT-MISSING-${randomUUID()}`,
        receivedOn: '2026-11-19',
        idempotencyKey: randomUUID(),
        lines: [{
          purchaseOrderLineId: order.lines[0].id,
          quantityReceived: '1',
          locationId,
        }],
      },
    )).rejects.toMatchObject({
      response: { code: 'LOT_REQUIRED' },
    });
    expect((await procurementService.listReceipts(tenantId, {
      purchaseOrderId: order.id,
    })).totalItems).toBe(1);
    expect(await stockService.getCurrentStock(tenantId, product.id, locationId, lot.id))
      .toBe(1);
  });

  it('updates suppliers with optimistic concurrency and deactivates without deleting historical quotes', async () => {
    const before = await transactionService.runForTenant(tenantId, async (trx) => trx('procurement_quotes')
      .where({ tenant_id: tenantId, supplier_id: firstSupplierId })
      .count({ total: '*' }).first(), { readOnly: true });
    expect(Number(before.total)).toBeGreaterThan(0);
    const listed = await procurementService.listSuppliers(tenantId, { search: 'Fournisseur Alpha' });
    const supplier = listed.items.find((item) => item.id === firstSupplierId);
    expect(supplier.version).toBe(1);

    const updated = await procurementService.updateSupplier(tenantId, requesterId, firstSupplierId, {
      expectedVersion: supplier.version,
      name: 'Fournisseur Alpha modifié',
    });
    expect(updated).toMatchObject({ name: 'Fournisseur Alpha modifié', version: 2, isActive: true });
    await expect(procurementService.updateSupplier(tenantId, requesterId, firstSupplierId, {
      expectedVersion: 1,
      name: 'Écriture obsolète',
    })).rejects.toMatchObject({ response: { code: 'PROCUREMENT_SUPPLIER_VERSION_CONFLICT' } });

    const inactive = await procurementService.deactivateSupplier(
      tenantId, requesterId, firstSupplierId, { expectedVersion: 2 },
    );
    expect(inactive).toMatchObject({ isActive: false, version: 3 });
    expect(await procurementService.deactivateSupplier(
      tenantId, requesterId, firstSupplierId, { expectedVersion: 1 },
    )).toMatchObject({ isActive: false, version: 3 });

    const after = await transactionService.runForTenant(tenantId, async (trx) => trx('procurement_quotes')
      .where({ tenant_id: tenantId, supplier_id: firstSupplierId })
      .count({ total: '*' }).first(), { readOnly: true });
    expect(after.total).toBe(before.total);
    const events = await transactionService.runForTenant(tenantId, async (trx) => trx('audit_logs')
      .where({ tenant_id: tenantId, entity_type: 'procurement_supplier', entity_id: firstSupplierId })
      .whereIn('action', ['procurement.supplier.updated', 'procurement.supplier.deactivated'])
      .count({ total: '*' }).first(), { readOnly: true });
    expect(Number(events.total)).toBeGreaterThanOrEqual(2);
  });
});
