'use strict';

const {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
} = require('@nestjs/common');
const {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} = require('@nestjs/swagger');
const { RequirePermissions } = require('../../common/auth-metadata');
const { httpErrorResponseSchema } = require('../../common/openapi.responses');
const { ZodValidationPipe } = require('../../common/zod-validation.pipe');
const {
  awardQuoteSchema,
  createReceiptSchema,
  createQuoteSchema,
  createRequestSchema,
  createSupplierSchema,
  deactivateSupplierSchema,
  createSupplierInvoiceSchema,
  listPurchaseOrdersSchema,
  listReceiptsSchema,
  listRequestsSchema,
  listSuppliersSchema,
  listSuppliersQueryInputSchema,
  listSupplierInvoicesSchema,
  updateSupplierSchema,
  uuidSchema,
} = require('./procurement.schemas');
const {
  createSupplierRequestSchema,
  updateSupplierRequestSchema,
  expectedVersionQuerySchema,
  listSuppliersQuerySchema,
  createRequestRequestSchema,
  listRequestsQuerySchema,
  createQuoteRequestSchema,
  awardQuoteRequestSchema,
  listPurchaseOrdersQuerySchema,
  createReceiptRequestSchema,
  listReceiptsQuerySchema,
  createSupplierInvoiceRequestSchema,
  listSupplierInvoicesQuerySchema,
  supplierResponseSchema,
  supplierListItemResponseSchema,
  purchaseRequestResponseSchema,
  purchaseRequestListItemResponseSchema,
  quoteResponseSchema,
  quoteComparisonResponseSchema,
  purchaseOrderResponseSchema,
  purchaseOrderListItemResponseSchema,
  receiptResponseSchema,
  receiptListItemResponseSchema,
  supplierInvoiceResponseSchema,
  supplierInvoiceListItemResponseSchema,
  paginatedResponseSchema,
} = require('./procurement.openapi');
const { ProcurementService } = require('./procurement.service');

class ProcurementController {
  constructor(procurementService) {
    this.procurementService = procurementService;
  }

  createSupplier(body, request) {
    return this.procurementService.createSupplier(
      request.user.tenantId,
      request.user.id,
      body,
    );
  }

  listSuppliers(query, request) {
    return this.procurementService.listSuppliers(request.user.tenantId, query);
  }

  updateSupplier(supplierId, body, request) {
    return this.procurementService.updateSupplier(
      request.user.tenantId,
      request.user.id,
      supplierId,
      body,
    );
  }

  deactivateSupplier(supplierId, query, request) {
    return this.procurementService.deactivateSupplier(
      request.user.tenantId,
      request.user.id,
      supplierId,
      query,
    );
  }

  createRequest(body, request) {
    return this.procurementService.createRequest(
      request.user.tenantId,
      request.user.id,
      body,
    );
  }

  listRequests(query, request) {
    return this.procurementService.listRequests(request.user.tenantId, query);
  }

  getRequest(requestId, request) {
    return this.procurementService.getRequest(request.user.tenantId, requestId);
  }

  createQuote(requestId, body, request) {
    return this.procurementService.createQuote(
      request.user.tenantId,
      request.user.id,
      requestId,
      body,
    );
  }

  getQuoteComparison(requestId, request) {
    return this.procurementService.getQuoteComparison(request.user.tenantId, requestId);
  }

  awardQuote(requestId, body, request) {
    return this.procurementService.awardQuote(
      request.user.tenantId,
      request.user.id,
      requestId,
      body,
    );
  }

  listPurchaseOrders(query, request) {
    return this.procurementService.listPurchaseOrders(request.user.tenantId, query);
  }

  getPurchaseOrder(orderId, request) {
    return this.procurementService.getPurchaseOrder(request.user.tenantId, orderId);
  }

  createReceipt(orderId, body, request) {
    return this.procurementService.createReceipt(
      request.user.tenantId,
      request.user.id,
      orderId,
      body,
    );
  }

  listReceipts(query, request) {
    return this.procurementService.listReceipts(request.user.tenantId, query);
  }

  createSupplierInvoice(body, request) {
    return this.procurementService.createSupplierInvoice(
      request.user.tenantId,
      request.user.id,
      body,
    );
  }

  listSupplierInvoices(query, request) {
    return this.procurementService.listSupplierInvoices(request.user.tenantId, query);
  }

  getSupplierInvoice(invoiceId, request) {
    return this.procurementService.getSupplierInvoice(request.user.tenantId, invoiceId);
  }

  acceptSupplierInvoiceException(invoiceId, request) {
    return this.procurementService.acceptSupplierInvoiceException(
      request.user.tenantId,
      request.user.id,
      invoiceId,
    );
  }
}

const ERROR_DESCRIPTIONS = {
  400: 'The request body, query parameters, or UUID is invalid.',
  401: 'A valid bearer access token is required.',
  403: 'The user does not have permission to perform this operation.',
  404: 'A referenced resource does not exist in this tenant.',
  409: 'The command conflicts with the current state or an idempotency constraint.',
};

function procurementErrorResponses(statuses) {
  return statuses.map((status) => ({
    status,
    description: ERROR_DESCRIPTIONS[status],
    schema: httpErrorResponseSchema,
  }));
}

function describeProcurementRoute(methodName, operation, details = {}) {
  const target = ProcurementController.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(target, methodName);
  ApiOperation(operation)(target, methodName, descriptor);
  if (details.body) ApiBody(details.body)(target, methodName, descriptor);
  for (const parameter of details.parameters || []) {
    ApiParam(parameter)(target, methodName, descriptor);
  }
  for (const query of details.queries || []) {
    ApiQuery({
      name: query.name,
      required: false,
      description: query.description,
      schema: query.schema,
    })(target, methodName, descriptor);
  }
  for (const response of details.responses || []) {
    ApiResponse(response)(target, methodName, descriptor);
  }
}

Inject(ProcurementService)(ProcurementController, undefined, 0);
Controller('procurement')(ProcurementController);
ApiTags('Procurement')(ProcurementController);
ApiBearerAuth()(ProcurementController);

Post('suppliers')(ProcurementController.prototype, 'createSupplier', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'createSupplier'));
Body(new ZodValidationPipe(createSupplierSchema))(ProcurementController.prototype, 'createSupplier', 0);
Req()(ProcurementController.prototype, 'createSupplier', 1);
RequirePermissions('procurement:suppliers:create')(ProcurementController.prototype, 'createSupplier', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'createSupplier'));
describeProcurementRoute('createSupplier', {
  summary: 'Create a supplier',
  description: 'Creates a supplier in the authenticated tenant.',
}, {
  body: { description: 'Supplier details.', schema: createSupplierRequestSchema },
  responses: [
    { status: 201, description: 'The created supplier.', schema: supplierResponseSchema },
    ...procurementErrorResponses([400, 401, 403, 409]),
  ],
});

Get('suppliers')(ProcurementController.prototype, 'listSuppliers', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'listSuppliers'));
Query(new ZodValidationPipe(listSuppliersQueryInputSchema))(ProcurementController.prototype, 'listSuppliers', 0);
Req()(ProcurementController.prototype, 'listSuppliers', 1);
RequirePermissions('procurement:read')(ProcurementController.prototype, 'listSuppliers', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'listSuppliers'));
describeProcurementRoute('listSuppliers', {
  summary: 'List tenant suppliers',
  description: 'Returns a paginated, tenant-scoped supplier list filtered by code, name, email, or active status.',
}, {
  queries: listSuppliersQuerySchema,
  responses: [
    {
      status: 200,
      description: 'A page of suppliers and pagination metadata.',
      schema: paginatedResponseSchema(supplierListItemResponseSchema),
    },
    ...procurementErrorResponses([400, 401, 403]),
  ],
});

Patch('suppliers/:supplierId')(ProcurementController.prototype, 'updateSupplier', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'updateSupplier'));
Param('supplierId', new ZodValidationPipe(uuidSchema))(ProcurementController.prototype, 'updateSupplier', 0);
Body(new ZodValidationPipe(updateSupplierSchema))(ProcurementController.prototype, 'updateSupplier', 1);
Req()(ProcurementController.prototype, 'updateSupplier', 2);
RequirePermissions('procurement:suppliers:update')(ProcurementController.prototype, 'updateSupplier', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'updateSupplier'));
describeProcurementRoute('updateSupplier', {
  summary: 'Update supplier details',
  description: 'Updates mutable supplier details using optimistic version checking. Supplier codes and historical purchase references remain unchanged.',
}, {
  parameters: [{ name: 'supplierId', required: true, schema: { type: 'string', format: 'uuid' } }],
  body: { description: 'Expected supplier version and at least one mutable field.', schema: updateSupplierRequestSchema },
  responses: [
    { status: 200, description: 'The updated supplier.', schema: supplierResponseSchema },
    ...procurementErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Delete('suppliers/:supplierId')(ProcurementController.prototype, 'deactivateSupplier', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'deactivateSupplier'));
Param('supplierId', new ZodValidationPipe(uuidSchema))(ProcurementController.prototype, 'deactivateSupplier', 0);
Query(new ZodValidationPipe(deactivateSupplierSchema))(ProcurementController.prototype, 'deactivateSupplier', 1);
Req()(ProcurementController.prototype, 'deactivateSupplier', 2);
RequirePermissions('procurement:suppliers:delete')(ProcurementController.prototype, 'deactivateSupplier', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'deactivateSupplier'));
describeProcurementRoute('deactivateSupplier', {
  summary: 'Deactivate a supplier',
  description: 'Soft-deletes a supplier by marking it inactive. Purchase orders, invoices, quotes, and audit history remain intact.',
}, {
  parameters: [{ name: 'supplierId', required: true, schema: { type: 'string', format: 'uuid' } }],
  queries: expectedVersionQuerySchema,
  responses: [
    { status: 200, description: 'The inactive supplier; repeated deletion is idempotent.', schema: supplierResponseSchema },
    ...procurementErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Post('requests')(ProcurementController.prototype, 'createRequest', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'createRequest'));
Body(new ZodValidationPipe(createRequestSchema))(ProcurementController.prototype, 'createRequest', 0);
Req()(ProcurementController.prototype, 'createRequest', 1);
RequirePermissions('procurement:requests:create')(ProcurementController.prototype, 'createRequest', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'createRequest'));
describeProcurementRoute('createRequest', {
  summary: 'Create a purchase request',
  description: 'Creates an idempotent request and its lines; optionally creates its Workflow approval instance atomically.',
}, {
  body: { description: 'Request data and at least one requested line.', schema: createRequestRequestSchema },
  responses: [
    {
      status: 201,
      description: 'The created purchase request with lines and optional approval state.',
      schema: purchaseRequestResponseSchema,
    },
    ...procurementErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Get('requests')(ProcurementController.prototype, 'listRequests', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'listRequests'));
Query(new ZodValidationPipe(listRequestsSchema))(ProcurementController.prototype, 'listRequests', 0);
Req()(ProcurementController.prototype, 'listRequests', 1);
RequirePermissions('procurement:read')(ProcurementController.prototype, 'listRequests', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'listRequests'));
describeProcurementRoute('listRequests', {
  summary: 'List purchase requests',
  description: 'Returns tenant-scoped requests, optionally filtered by status and code/title.',
}, {
  queries: listRequestsQuerySchema,
  responses: [
    {
      status: 200,
      description: 'A page of purchase requests and pagination metadata.',
      schema: paginatedResponseSchema(purchaseRequestListItemResponseSchema),
    },
    ...procurementErrorResponses([400, 401, 403]),
  ],
});

Get('requests/:id')(ProcurementController.prototype, 'getRequest', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'getRequest'));
Param('id', new ZodValidationPipe(uuidSchema))(ProcurementController.prototype, 'getRequest', 0);
Req()(ProcurementController.prototype, 'getRequest', 1);
RequirePermissions('procurement:read')(ProcurementController.prototype, 'getRequest', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'getRequest'));
describeProcurementRoute('getRequest', {
  summary: 'Get a purchase request',
  description: 'Returns the request, its lines, award details, and optional Workflow approval state.',
}, {
  parameters: [{
    name: 'id',
    required: true,
    description: 'Purchase request UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  responses: [
    { status: 200, description: 'The purchase request and its lines.', schema: purchaseRequestResponseSchema },
    ...procurementErrorResponses([400, 401, 403, 404]),
  ],
});

Post('requests/:id/quotes')(ProcurementController.prototype, 'createQuote', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'createQuote'));
Param('id', new ZodValidationPipe(uuidSchema))(ProcurementController.prototype, 'createQuote', 0);
Body(new ZodValidationPipe(createQuoteSchema))(ProcurementController.prototype, 'createQuote', 1);
Req()(ProcurementController.prototype, 'createQuote', 2);
RequirePermissions('procurement:quotes:create')(ProcurementController.prototype, 'createQuote', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'createQuote'));
describeProcurementRoute('createQuote', {
  summary: 'Submit a supplier quote',
  description: 'Adds an idempotent quote to an open purchase request; the quote must cover every request line.',
}, {
  parameters: [{
    name: 'id',
    required: true,
    description: 'Purchase request UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  body: { description: 'Supplier quote and one price for each request line.', schema: createQuoteRequestSchema },
  responses: [
    { status: 201, description: 'The submitted quote and its lines.', schema: quoteResponseSchema },
    ...procurementErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Get('requests/:id/quote-comparison')(ProcurementController.prototype, 'getQuoteComparison', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'getQuoteComparison'));
Param('id', new ZodValidationPipe(uuidSchema))(ProcurementController.prototype, 'getQuoteComparison', 0);
Req()(ProcurementController.prototype, 'getQuoteComparison', 1);
RequirePermissions('procurement:read')(ProcurementController.prototype, 'getQuoteComparison', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'getQuoteComparison'));
describeProcurementRoute('getQuoteComparison', {
  summary: 'Compare purchase request quotes',
  description: 'Returns quote totals and line-level prices calculated using PostgreSQL decimal arithmetic.',
}, {
  parameters: [{
    name: 'id',
    required: true,
    description: 'Purchase request UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  responses: [
    { status: 200, description: 'Quote comparison for the purchase request.', schema: quoteComparisonResponseSchema },
    ...procurementErrorResponses([400, 401, 403, 404]),
  ],
});

Post('requests/:id/award')(ProcurementController.prototype, 'awardQuote', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'awardQuote'));
Param('id', new ZodValidationPipe(uuidSchema))(ProcurementController.prototype, 'awardQuote', 0);
Body(new ZodValidationPipe(awardQuoteSchema))(ProcurementController.prototype, 'awardQuote', 1);
Req()(ProcurementController.prototype, 'awardQuote', 2);
RequirePermissions('procurement:award')(ProcurementController.prototype, 'awardQuote', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'awardQuote'));
describeProcurementRoute('awardQuote', {
  summary: 'Award a supplier quote',
  description: 'Awards a quote, rejects competing submitted quotes, and creates the immutable purchase order atomically.',
}, {
  parameters: [{
    name: 'id',
    required: true,
    description: 'Purchase request UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  body: { description: 'Selected quote and award idempotency key.', schema: awardQuoteRequestSchema },
  responses: [
    {
      status: 201,
      description: 'The awarded request, including the generated purchase order reference.',
      schema: purchaseRequestResponseSchema,
    },
    ...procurementErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Get('orders')(ProcurementController.prototype, 'listPurchaseOrders', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'listPurchaseOrders'));
Query(new ZodValidationPipe(listPurchaseOrdersSchema))(ProcurementController.prototype, 'listPurchaseOrders', 0);
Req()(ProcurementController.prototype, 'listPurchaseOrders', 1);
RequirePermissions('procurement:orders:read')(ProcurementController.prototype, 'listPurchaseOrders', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'listPurchaseOrders'));
describeProcurementRoute('listPurchaseOrders', {
  summary: 'List purchase orders',
  description: 'Returns tenant-scoped purchase orders, optionally filtered by request.',
}, {
  queries: listPurchaseOrdersQuerySchema,
  responses: [
    {
      status: 200,
      description: 'A page of purchase orders and pagination metadata.',
      schema: paginatedResponseSchema(purchaseOrderListItemResponseSchema),
    },
    ...procurementErrorResponses([400, 401, 403]),
  ],
});

Get('orders/:id')(ProcurementController.prototype, 'getPurchaseOrder', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'getPurchaseOrder'));
Param('id', new ZodValidationPipe(uuidSchema))(ProcurementController.prototype, 'getPurchaseOrder', 0);
Req()(ProcurementController.prototype, 'getPurchaseOrder', 1);
RequirePermissions('procurement:orders:read')(ProcurementController.prototype, 'getPurchaseOrder', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'getPurchaseOrder'));
describeProcurementRoute('getPurchaseOrder', {
  summary: 'Get a purchase order',
  description: 'Returns the immutable purchase order and its line items.',
}, {
  parameters: [{
    name: 'id',
    required: true,
    description: 'Purchase order UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  responses: [
    { status: 200, description: 'The purchase order and its lines.', schema: purchaseOrderResponseSchema },
    ...procurementErrorResponses([400, 401, 403, 404]),
  ],
});

Post('orders/:id/receipts')(ProcurementController.prototype, 'createReceipt', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'createReceipt'));
Param('id', new ZodValidationPipe(uuidSchema))(ProcurementController.prototype, 'createReceipt', 0);
Body(new ZodValidationPipe(createReceiptSchema))(ProcurementController.prototype, 'createReceipt', 1);
Req()(ProcurementController.prototype, 'createReceipt', 2);
RequirePermissions('procurement:receipts:create')(ProcurementController.prototype, 'createReceipt', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'createReceipt'));
describeProcurementRoute('createReceipt', {
  summary: 'Record a purchase order receipt',
  description: 'Records an idempotent partial receipt; cumulative received quantities cannot exceed the order.',
}, {
  parameters: [{
    name: 'id',
    required: true,
    description: 'Purchase order UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  body: { description: 'Receipt details and received quantities by order line.', schema: createReceiptRequestSchema },
  responses: [
    { status: 201, description: 'The recorded receipt and its lines.', schema: receiptResponseSchema },
    ...procurementErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Get('receipts')(ProcurementController.prototype, 'listReceipts', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'listReceipts'));
Query(new ZodValidationPipe(listReceiptsSchema))(ProcurementController.prototype, 'listReceipts', 0);
Req()(ProcurementController.prototype, 'listReceipts', 1);
RequirePermissions('procurement:receipts:read')(ProcurementController.prototype, 'listReceipts', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'listReceipts'));
describeProcurementRoute('listReceipts', {
  summary: 'List purchase order receipts',
  description: 'Returns tenant-scoped receipts, optionally filtered by purchase order.',
}, {
  queries: listReceiptsQuerySchema,
  responses: [
    {
      status: 200,
      description: 'A page of purchase order receipts and pagination metadata.',
      schema: paginatedResponseSchema(receiptListItemResponseSchema),
    },
    ...procurementErrorResponses([400, 401, 403]),
  ],
});

Post('invoices')(ProcurementController.prototype, 'createSupplierInvoice', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'createSupplierInvoice'));
Body(new ZodValidationPipe(createSupplierInvoiceSchema))(ProcurementController.prototype, 'createSupplierInvoice', 0);
Req()(ProcurementController.prototype, 'createSupplierInvoice', 1);
RequirePermissions('procurement:invoices:create')(ProcurementController.prototype, 'createSupplierInvoice', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'createSupplierInvoice'));
describeProcurementRoute('createSupplierInvoice', {
  summary: 'Record a supplier invoice',
  description: 'Matches invoice lines against received quantities and order prices; discrepancies require an approval workflow.',
}, {
  body: { description: 'Invoice details and line-level quantities and prices.', schema: createSupplierInvoiceRequestSchema },
  responses: [
    {
      status: 201,
      description: 'The invoice, reconciliation status, and any linked approval workflow.',
      schema: supplierInvoiceResponseSchema,
    },
    ...procurementErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Get('invoices')(ProcurementController.prototype, 'listSupplierInvoices', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'listSupplierInvoices'));
Query(new ZodValidationPipe(listSupplierInvoicesSchema))(ProcurementController.prototype, 'listSupplierInvoices', 0);
Req()(ProcurementController.prototype, 'listSupplierInvoices', 1);
RequirePermissions('procurement:invoices:read')(ProcurementController.prototype, 'listSupplierInvoices', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'listSupplierInvoices'));
describeProcurementRoute('listSupplierInvoices', {
  summary: 'List supplier invoices',
  description: 'Returns tenant-scoped invoices, optionally filtered by purchase order and reconciliation status.',
}, {
  queries: listSupplierInvoicesQuerySchema,
  responses: [
    {
      status: 200,
      description: 'A page of supplier invoices and pagination metadata.',
      schema: paginatedResponseSchema(supplierInvoiceListItemResponseSchema),
    },
    ...procurementErrorResponses([400, 401, 403]),
  ],
});

Get('invoices/:id')(ProcurementController.prototype, 'getSupplierInvoice', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'getSupplierInvoice'));
Param('id', new ZodValidationPipe(uuidSchema))(ProcurementController.prototype, 'getSupplierInvoice', 0);
Req()(ProcurementController.prototype, 'getSupplierInvoice', 1);
RequirePermissions('procurement:invoices:read')(ProcurementController.prototype, 'getSupplierInvoice', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'getSupplierInvoice'));
describeProcurementRoute('getSupplierInvoice', {
  summary: 'Get a supplier invoice',
  description: 'Returns the invoice, reconciliation state, and line-level comparison with the purchase order.',
}, {
  parameters: [{
    name: 'id',
    required: true,
    description: 'Supplier invoice UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  responses: [
    { status: 200, description: 'The supplier invoice and its lines.', schema: supplierInvoiceResponseSchema },
    ...procurementErrorResponses([400, 401, 403, 404]),
  ],
});

Post('invoices/:id/accept-exception')(ProcurementController.prototype, 'acceptSupplierInvoiceException', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'acceptSupplierInvoiceException'));
Param('id', new ZodValidationPipe(uuidSchema))(ProcurementController.prototype, 'acceptSupplierInvoiceException', 0);
Req()(ProcurementController.prototype, 'acceptSupplierInvoiceException', 1);
RequirePermissions('procurement:invoices:exceptions:accept')(ProcurementController.prototype, 'acceptSupplierInvoiceException', Object.getOwnPropertyDescriptor(ProcurementController.prototype, 'acceptSupplierInvoiceException'));
describeProcurementRoute('acceptSupplierInvoiceException', {
  summary: 'Accept an approved invoice exception',
  description: 'Accepts an invoice discrepancy only after its linked Workflow instance is approved.',
}, {
  parameters: [{
    name: 'id',
    required: true,
    description: 'Supplier invoice UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  responses: [
    {
      status: 201,
      description: 'The invoice with its exception accepted.',
      schema: supplierInvoiceResponseSchema,
    },
    ...procurementErrorResponses([400, 401, 403, 404, 409]),
  ],
});

module.exports = { ProcurementController };
