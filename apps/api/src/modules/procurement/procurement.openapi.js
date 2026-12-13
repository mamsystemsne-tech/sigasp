'use strict';

const uuid = { type: 'string', format: 'uuid' };
const date = { type: 'string', format: 'date' };
const dateTime = { type: 'string', format: 'date-time' };
const quantity = {
  type: 'string',
  pattern: '^\\d{1,15}(\\.\\d{1,3})?$',
};
const price = {
  type: 'string',
  pattern: '^\\d{1,14}(\\.\\d{1,4})?$',
};
const calculatedAmount = {
  type: 'string',
  pattern: '^\\d{1,15}(\\.\\d{1,7})?$',
};
const currency = {
  type: 'string',
  minLength: 3,
  maxLength: 3,
  pattern: '^[A-Za-z]{3}$',
};
const idempotencyKey = { type: 'string', minLength: 1, maxLength: 128 };
const page = { type: 'integer', minimum: 1, default: 1 };
const pageSize = { type: 'integer', minimum: 1, maximum: 100, default: 25 };
const metadata = { type: 'object', additionalProperties: true };

const createSupplierRequestSchema = {
  type: 'object',
  required: ['code', 'name'],
  properties: {
    code: { type: 'string', minLength: 1, maxLength: 80, pattern: '^[A-Za-z0-9._-]+$' },
    name: { type: 'string', minLength: 1, maxLength: 180 },
    email: { type: 'string', format: 'email', maxLength: 254 },
    phone: { type: 'string', minLength: 1, maxLength: 40 },
    registrationNumber: { type: 'string', minLength: 1, maxLength: 100 },
  },
};

const updateSupplierRequestSchema = {
  type: 'object',
  required: ['expectedVersion'],
  minProperties: 2,
  additionalProperties: false,
  properties: {
    expectedVersion: { type: 'integer', minimum: 1 },
    name: { type: 'string', minLength: 1, maxLength: 180 },
    email: { type: 'string', format: 'email', maxLength: 254, nullable: true },
    phone: { type: 'string', minLength: 1, maxLength: 40, nullable: true },
    registrationNumber: { type: 'string', minLength: 1, maxLength: 100, nullable: true },
    isActive: { type: 'boolean' },
  },
};

const expectedVersionQuerySchema = [
  { name: 'expectedVersion', required: true, schema: { type: 'integer', minimum: 1 } },
];

const listSuppliersQuerySchema = [
  { name: 'page', schema: page, description: 'Page number, starting at 1.' },
  { name: 'pageSize', schema: pageSize, description: 'Maximum number of suppliers; at most 100.' },
  { name: 'search', schema: { type: 'string', maxLength: 120 }, description: 'Search supplier code, name, or email.' },
  { name: 'active', schema: { type: 'string', enum: ['true', 'false'] }, description: 'Filter by active status.' },
];

const purchaseRequestLineSchema = {
  type: 'object',
  required: ['description', 'quantity'],
  properties: {
    productId: { ...uuid, nullable: true },
    description: { type: 'string', minLength: 1, maxLength: 500 },
    quantity,
    unit: { type: 'string', minLength: 1, maxLength: 40, default: 'unit' },
    estimatedUnitPrice: { ...price, nullable: true },
    specifications: { ...metadata, default: {} },
  },
};

const createRequestRequestSchema = {
  type: 'object',
  required: ['code', 'title', 'idempotencyKey', 'lines'],
  properties: {
    code: { type: 'string', minLength: 1, maxLength: 80, pattern: '^[A-Za-z0-9._-]+$' },
    title: { type: 'string', minLength: 1, maxLength: 180 },
    description: { type: 'string', maxLength: 10000, default: '' },
    currency: { ...currency, default: 'EUR' },
    requiredBy: date,
    approvalDefinitionId: uuid,
    idempotencyKey,
    lines: {
      type: 'array',
      minItems: 1,
      maxItems: 100,
      items: purchaseRequestLineSchema,
    },
  },
};

const listRequestsQuerySchema = [
  { name: 'page', schema: page, description: 'Page number, starting at 1.' },
  { name: 'pageSize', schema: pageSize, description: 'Maximum number of requests; at most 100.' },
  { name: 'status', schema: { type: 'string', enum: ['open', 'awarded'] }, description: 'Filter by request status.' },
  { name: 'search', schema: { type: 'string', maxLength: 120 }, description: 'Search request code or title.' },
];

const createQuoteRequestSchema = {
  type: 'object',
  required: [
    'supplierId',
    'quoteReference',
    'currency',
    'deliveryDays',
    'idempotencyKey',
    'lines',
  ],
  properties: {
    supplierId: uuid,
    quoteReference: { type: 'string', minLength: 1, maxLength: 100 },
    currency,
    deliveryDays: { type: 'integer', minimum: 0, maximum: 3650 },
    idempotencyKey,
    lines: {
      type: 'array',
      minItems: 1,
      maxItems: 100,
      items: {
        type: 'object',
        required: ['requestLineId', 'unitPrice'],
        properties: {
          requestLineId: uuid,
          unitPrice: price,
          notes: { type: 'string', maxLength: 2000, default: '' },
        },
      },
    },
  },
};

const awardQuoteRequestSchema = {
  type: 'object',
  required: ['quoteId', 'idempotencyKey'],
  properties: { quoteId: uuid, idempotencyKey },
};

const listPurchaseOrdersQuerySchema = [
  { name: 'page', schema: page, description: 'Page number, starting at 1.' },
  { name: 'pageSize', schema: pageSize, description: 'Maximum number of orders; at most 100.' },
  { name: 'requestId', schema: uuid, description: 'Filter orders by purchase request.' },
];

const createReceiptRequestSchema = {
  type: 'object',
  required: ['receiptNumber', 'receivedOn', 'idempotencyKey', 'lines'],
  properties: {
    receiptNumber: { type: 'string', minLength: 1, maxLength: 100 },
    receivedOn: date,
    idempotencyKey,
    notes: { type: 'string', maxLength: 2000, default: '' },
    lines: {
      type: 'array',
      minItems: 1,
      maxItems: 100,
      items: {
        type: 'object',
        required: ['purchaseOrderLineId', 'quantityReceived'],
        properties: {
          purchaseOrderLineId: uuid,
          quantityReceived: quantity,
          locationId: {
            ...uuid,
            description: 'Required when the purchase-order line has a product.',
          },
          lotId: {
            ...uuid,
            description: 'Required for products configured for lot tracking.',
          },
        },
      },
    },
  },
};

const listReceiptsQuerySchema = [
  { name: 'page', schema: page, description: 'Page number, starting at 1.' },
  { name: 'pageSize', schema: pageSize, description: 'Maximum number of receipts; at most 100.' },
  { name: 'purchaseOrderId', schema: uuid, description: 'Filter receipts by purchase order.' },
];

const createSupplierInvoiceRequestSchema = {
  type: 'object',
  required: [
    'purchaseOrderId',
    'invoiceNumber',
    'invoiceDate',
    'currency',
    'idempotencyKey',
    'lines',
  ],
  properties: {
    purchaseOrderId: uuid,
    invoiceNumber: { type: 'string', minLength: 1, maxLength: 120 },
    invoiceDate: date,
    currency,
    idempotencyKey,
    exceptionApprovalDefinitionId: uuid,
    lines: {
      type: 'array',
      minItems: 1,
      maxItems: 100,
      items: {
        type: 'object',
        required: ['purchaseOrderLineId', 'quantityInvoiced', 'unitPrice'],
        properties: {
          purchaseOrderLineId: uuid,
          quantityInvoiced: quantity,
          unitPrice: price,
        },
      },
    },
  },
};

const listSupplierInvoicesQuerySchema = [
  { name: 'page', schema: page, description: 'Page number, starting at 1.' },
  { name: 'pageSize', schema: pageSize, description: 'Maximum number of invoices; at most 100.' },
  { name: 'purchaseOrderId', schema: uuid, description: 'Filter invoices by purchase order.' },
  {
    name: 'status',
    schema: { type: 'string', enum: ['matched', 'exception_pending', 'exception_accepted'] },
    description: 'Filter by reconciliation status.',
  },
];

const supplierResponseSchema = {
  type: 'object',
  required: [
    'id',
    'code',
    'name',
    'email',
    'phone',
    'registrationNumber',
    'isActive',
    'createdBy',
    'createdAt',
    'version',
    'updatedAt',
  ],
  properties: {
    id: uuid,
    code: { type: 'string' },
    name: { type: 'string' },
    email: { type: 'string', format: 'email', nullable: true },
    phone: { type: 'string', nullable: true },
    registrationNumber: { type: 'string', nullable: true },
    isActive: { type: 'boolean' },
    createdBy: { ...uuid, nullable: true },
    createdAt: dateTime,
    version: { type: 'integer', minimum: 1 },
    updatedAt: dateTime,
  },
};

const supplierListItemResponseSchema = {
  ...supplierResponseSchema,
  required: supplierResponseSchema.required.filter((field) => field !== 'createdBy'),
  properties: Object.fromEntries(
    Object.entries(supplierResponseSchema.properties)
      .filter(([field]) => field !== 'createdBy'),
  ),
};

const purchaseRequestLineResponseSchema = {
  type: 'object',
  required: [
    'id',
    'lineNumber',
    'productId',
    'description',
    'quantity',
    'unit',
    'estimatedUnitPrice',
    'specifications',
  ],
  properties: {
    id: uuid,
    lineNumber: { type: 'integer', minimum: 1 },
    productId: { ...uuid, nullable: true },
    description: { type: 'string' },
    quantity,
    unit: { type: 'string' },
    estimatedUnitPrice: { ...price, nullable: true },
    specifications: metadata,
  },
};

const purchaseRequestResponseSchema = {
  type: 'object',
  required: [
    'id',
    'code',
    'title',
    'description',
    'currency',
    'requiredBy',
    'status',
    'idempotencyKey',
    'createdBy',
    'approvalInstanceId',
    'approvalDefinitionId',
    'approvalState',
    'awardedQuoteId',
    'purchaseOrderId',
    'purchaseOrderNumber',
    'createdAt',
    'updatedAt',
    'lines',
  ],
  properties: {
    id: uuid,
    code: { type: 'string' },
    title: { type: 'string' },
    description: { type: 'string' },
    currency,
    requiredBy: { ...date, nullable: true },
    status: { type: 'string', enum: ['open', 'awarded'] },
    idempotencyKey,
    createdBy: { ...uuid, nullable: true },
    approvalInstanceId: { ...uuid, nullable: true },
    approvalDefinitionId: { ...uuid, nullable: true },
    approvalState: { type: 'string', nullable: true },
    awardedQuoteId: { ...uuid, nullable: true },
    purchaseOrderId: { ...uuid, nullable: true },
    purchaseOrderNumber: { type: 'string', nullable: true },
    createdAt: dateTime,
    updatedAt: dateTime,
    lines: { type: 'array', items: purchaseRequestLineResponseSchema },
  },
};

const purchaseRequestListItemResponseSchema = {
  type: 'object',
  required: ['id', 'code', 'title', 'currency', 'status', 'approvalState', 'createdBy', 'createdAt'],
  properties: {
    id: uuid,
    code: { type: 'string' },
    title: { type: 'string' },
    currency,
    status: { type: 'string', enum: ['open', 'awarded'] },
    approvalState: { type: 'string', nullable: true },
    createdBy: { ...uuid, nullable: true },
    createdAt: dateTime,
  },
};

const quoteResponseSchema = {
  type: 'object',
  required: [
    'id',
    'requestId',
    'supplierId',
    'quoteReference',
    'currency',
    'deliveryDays',
    'status',
    'idempotencyKey',
    'createdBy',
    'awardedAt',
    'createdAt',
    'lines',
  ],
  properties: {
    id: uuid,
    requestId: uuid,
    supplierId: uuid,
    quoteReference: { type: 'string' },
    currency,
    deliveryDays: { type: 'integer', minimum: 0 },
    status: { type: 'string', enum: ['submitted', 'awarded', 'rejected'] },
    idempotencyKey,
    createdBy: { ...uuid, nullable: true },
    awardedAt: { ...dateTime, nullable: true },
    createdAt: dateTime,
    lines: {
      type: 'array',
      items: {
        type: 'object',
        required: ['requestLineId', 'unitPrice', 'notes'],
        properties: {
          requestLineId: uuid,
          unitPrice: price,
          notes: { type: 'string' },
        },
      },
    },
  },
};

const quoteComparisonResponseSchema = {
  type: 'object',
  required: ['requestId', 'currency', 'quotes'],
  properties: {
    requestId: uuid,
    currency,
    quotes: {
      type: 'array',
      items: {
        type: 'object',
        required: [
          'id',
          'supplierId',
          'supplierCode',
          'supplierName',
          'quoteReference',
          'currency',
          'deliveryDays',
          'status',
          'totalAmount',
          'lines',
        ],
        properties: {
          id: uuid,
          supplierId: uuid,
          supplierCode: { type: 'string' },
          supplierName: { type: 'string' },
          quoteReference: { type: 'string' },
          currency,
          deliveryDays: { type: 'integer', minimum: 0 },
          status: { type: 'string', enum: ['submitted', 'awarded', 'rejected'] },
          totalAmount: calculatedAmount,
          lines: {
            type: 'array',
            items: {
              type: 'object',
              required: [
                'requestLineId',
                'lineNumber',
                'description',
                'quantity',
                'unitPrice',
                'lineTotal',
              ],
              properties: {
                requestLineId: uuid,
                lineNumber: { type: 'integer', minimum: 1 },
                description: { type: 'string' },
                quantity,
                unitPrice: price,
                lineTotal: calculatedAmount,
              },
            },
          },
        },
      },
    },
  },
};

const purchaseOrderLineResponseSchema = {
  type: 'object',
  required: [
    'id',
    'requestLineId',
    'productId',
    'lineNumber',
    'description',
    'quantity',
    'unit',
    'unitPrice',
  ],
  properties: {
    id: uuid,
    requestLineId: uuid,
    productId: { ...uuid, nullable: true },
    lineNumber: { type: 'integer', minimum: 1 },
    description: { type: 'string' },
    quantity,
    unit: { type: 'string' },
    unitPrice: price,
  },
};

const purchaseOrderResponseSchema = {
  type: 'object',
  required: [
    'id',
    'requestId',
    'quoteId',
    'supplierId',
    'supplierCode',
    'supplierName',
    'orderNumber',
    'currency',
    'totalAmount',
    'idempotencyKey',
    'createdBy',
    'createdAt',
    'lines',
  ],
  properties: {
    id: uuid,
    requestId: uuid,
    quoteId: uuid,
    supplierId: uuid,
    supplierCode: { type: 'string' },
    supplierName: { type: 'string' },
    orderNumber: { type: 'string' },
    currency,
    totalAmount: price,
    idempotencyKey,
    createdBy: { ...uuid, nullable: true },
    createdAt: dateTime,
    lines: { type: 'array', items: purchaseOrderLineResponseSchema },
  },
};

const purchaseOrderListItemResponseSchema = {
  type: 'object',
  required: ['id', 'requestId', 'quoteId', 'supplierId', 'orderNumber', 'currency', 'totalAmount', 'createdAt'],
  properties: {
    id: uuid,
    requestId: uuid,
    quoteId: uuid,
    supplierId: uuid,
    orderNumber: { type: 'string' },
    currency,
    totalAmount: price,
    createdAt: dateTime,
  },
};

const receiptResponseSchema = {
  type: 'object',
  required: [
    'id',
    'purchaseOrderId',
    'receiptNumber',
    'receivedOn',
    'idempotencyKey',
    'notes',
    'createdBy',
    'createdAt',
    'lines',
  ],
  properties: {
    id: uuid,
    purchaseOrderId: uuid,
    receiptNumber: { type: 'string' },
    receivedOn: date,
    idempotencyKey,
    notes: { type: 'string' },
    createdBy: { ...uuid, nullable: true },
    createdAt: dateTime,
    lines: {
      type: 'array',
      items: {
        type: 'object',
        required: [
          'id',
          'purchaseOrderLineId',
          'quantityReceived',
          'stockEntryId',
          'locationId',
          'lotId',
        ],
        properties: {
          id: uuid,
          purchaseOrderLineId: uuid,
          quantityReceived: quantity,
          stockEntryId: { ...uuid, nullable: true },
          locationId: { ...uuid, nullable: true },
          lotId: { ...uuid, nullable: true },
        },
      },
    },
  },
};

const receiptListItemResponseSchema = {
  type: 'object',
  required: ['id', 'purchaseOrderId', 'receiptNumber', 'receivedOn', 'createdAt'],
  properties: {
    id: uuid,
    purchaseOrderId: uuid,
    receiptNumber: { type: 'string' },
    receivedOn: date,
    createdAt: dateTime,
  },
};

const supplierInvoiceLineResponseSchema = {
  type: 'object',
  required: [
    'id',
    'purchaseOrderLineId',
    'lineNumber',
    'description',
    'quantityInvoiced',
    'unitPrice',
    'lineAmount',
    'orderedUnitPrice',
  ],
  properties: {
    id: uuid,
    purchaseOrderLineId: uuid,
    lineNumber: { type: 'integer', minimum: 1 },
    description: { type: 'string' },
    quantityInvoiced: quantity,
    unitPrice: price,
    lineAmount: price,
    orderedUnitPrice: price,
  },
};

const supplierInvoiceResponseSchema = {
  type: 'object',
  required: [
    'id',
    'purchaseOrderId',
    'supplierId',
    'invoiceNumber',
    'invoiceDate',
    'currency',
    'totalAmount',
    'status',
    'idempotencyKey',
    'exceptionApprovalInstanceId',
    'exceptionApprovalDefinitionId',
    'exceptionApprovalState',
    'acceptedBy',
    'acceptedAt',
    'createdBy',
    'createdAt',
    'lines',
  ],
  properties: {
    id: uuid,
    purchaseOrderId: uuid,
    supplierId: uuid,
    invoiceNumber: { type: 'string' },
    invoiceDate: date,
    currency,
    totalAmount: price,
    status: { type: 'string', enum: ['matched', 'exception_pending', 'exception_accepted'] },
    idempotencyKey,
    exceptionApprovalInstanceId: { ...uuid, nullable: true },
    exceptionApprovalDefinitionId: { ...uuid, nullable: true },
    exceptionApprovalState: { type: 'string', nullable: true },
    acceptedBy: { ...uuid, nullable: true },
    acceptedAt: { ...dateTime, nullable: true },
    createdBy: { ...uuid, nullable: true },
    createdAt: dateTime,
    lines: { type: 'array', items: supplierInvoiceLineResponseSchema },
  },
};

const supplierInvoiceListItemResponseSchema = {
  type: 'object',
  required: [
    'id',
    'purchaseOrderId',
    'supplierId',
    'invoiceNumber',
    'invoiceDate',
    'currency',
    'totalAmount',
    'status',
    'exceptionApprovalInstanceId',
    'createdAt',
  ],
  properties: {
    id: uuid,
    purchaseOrderId: uuid,
    supplierId: uuid,
    invoiceNumber: { type: 'string' },
    invoiceDate: date,
    currency,
    totalAmount: price,
    status: { type: 'string', enum: ['matched', 'exception_pending', 'exception_accepted'] },
    exceptionApprovalInstanceId: { ...uuid, nullable: true },
    createdAt: dateTime,
  },
};

function paginatedResponseSchema(itemSchema) {
  return {
    type: 'object',
    required: ['items', 'totalItems', 'page', 'pageSize', 'totalPages'],
    properties: {
      items: { type: 'array', items: itemSchema },
      totalItems: { type: 'integer', minimum: 0 },
      page,
      pageSize,
      totalPages: { type: 'integer', minimum: 0 },
    },
  };
}

module.exports = {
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
};
