'use strict';

const http = require('node:http');
const { randomBytes } = require('node:crypto');

const webOrigin = process.env.MOCK_WEB_ORIGIN || 'http://localhost:3101';
const tenantId = '11111111-1111-4111-8111-111111111111';
const userId = '22222222-2222-4222-8222-222222222222';
const orderId = '33333333-3333-4333-8333-333333333333';
const orderLineId = '44444444-4444-4444-8444-444444444444';
const productId = '55555555-5555-4555-8555-555555555555';
const locationId = '66666666-6666-4666-8666-666666666666';
const stockEntryId = '77777777-7777-4777-8777-777777777777';
const transferId = '12121212-1212-4121-8121-121212121212';
const transferLineId = '13131313-1313-4131-8131-131313131313';
const workflowInstanceId = '16161616-1616-4161-8161-161616161616';
const workflowDefinitionId = '17171717-1717-4171-8171-171717171717';
const workflowAssignmentId = '18181818-1818-4181-8181-181818181818';
const workflowAssigneeId = '45454545-4545-4545-8545-454545454545';
const lotId = '19191919-1919-4191-9191-191919191919';
const financeCashAccountId = '20202020-2020-4020-8020-202020202020';
const financeExpenseAccountId = '21212121-2121-4121-8121-212121212121';
const financeBudgetId = '22222222-2222-4222-8222-222222222223';
const financeJournalId = '23232323-2323-4323-8323-232323232323';
const financeJournalLineId = '24242424-2424-4424-8424-242424242424';
const financePaymentId = '25252525-2525-4525-8525-252525252525';
const offlineDeviceId = '27272727-2727-4727-8727-272727272727';
const offlineOperationId = '28282828-2828-4828-8828-282828282828';
const supplierInvoiceId = '29292929-2929-4929-8929-292929292929';
const supplierInvoiceLineId = '30303030-3030-4030-8030-303030303030';
const inactiveSupplierId = '35353535-3535-4535-8535-353535353535';
const purchaseRequestId = '31313131-3131-4131-8131-313131313131';
const purchaseRequestLineId = '32323232-3232-4232-8232-323232323232';
const purchaseQuoteId = '34343434-3434-4434-8434-343434343434';

let currentPrincipal = null;

const apiKeyList = Array.from({ length: 26 }, (_, index) => ({
  id: `46464646-4646-4646-8464-${String(index + 1).padStart(12, '0')}`,
  name: index === 0 ? 'Clé stock de démonstration' : `Clé API ${index + 1}`,
  permissions: index === 0 ? ['stock:read'] : ['procurement:read'],
  created_at: '2026-11-25T10:00:00.000Z',
  expires_at: '2027-01-25T10:00:00.000Z',
  last_used_at: index === 0 ? '2026-12-01T10:00:00.000Z' : null,
  revoked_at: index === 1 ? '2026-12-02T10:00:00.000Z' : null,
}));

const mfaRecoveryRequests = [{
  id: '36363636-3636-4636-8636-363636363636',
  target_user_id: '37373737-3737-4737-8737-373737373737',
  target_display_name: 'Compte à réenrôler',
  requested_by_user_id: '38383838-3838-4838-8838-383838383838',
  requested_by_display_name: 'Administratrice demandeuse',
  case_reference: 'MFA-2026-0042',
  created_at: new Date(Date.now() - 5 * 60_000).toISOString(),
  expires_at: new Date(Date.now() + 25 * 60_000).toISOString(),
}];

const permissions = [
  'procurement:read',
  'procurement:requests:create',
  'procurement:quotes:create',
  'procurement:award',
  'procurement:suppliers:create',
  'procurement:suppliers:update',
  'procurement:suppliers:delete',
  'procurement:orders:read',
  'procurement:receipts:read',
  'procurement:receipts:create',
  'stock:read',
  'auth:mfa:manage',
  'users:mfa:recover',
  'api-keys:manage',
  'stock:create',
  'stock:products:update',
  'stock:warehouses:update',
  'stock:locations:update',
];

const stockProduct = {
  id: productId,
  sku: 'SKU-001',
  name: 'Carton de fournitures',
  description: '',
  unit: 'unit',
  isActive: true,
  lotTrackingEnabled: false,
  expiryTrackingEnabled: false,
  createdAt: '2026-11-25T10:00:00.000Z',
  updatedAt: '2026-11-25T10:00:00.000Z',
  version: 1,
};

const stockMovement = {
  id: stockEntryId,
  productId,
  locationId,
  lotId: null,
  productSku: stockProduct.sku,
  productName: stockProduct.name,
  warehouseCode: 'DEPOT-01',
  locationCode: 'R-01',
  lotNumber: null,
  operation: 'IN',
  quantity: 5,
  referenceCode: 'REC-2026-001',
  reason: 'Réception de démonstration',
  metadata: {},
  createdAt: '2026-11-25T10:00:00.000Z',
};
const stockMovements = [stockMovement];

const lotListItem = {
  id: lotId,
  productId,
  productSku: stockProduct.sku,
  productName: stockProduct.name,
  lotNumber: 'LOT-DEMO-001',
  manufacturedOn: '2026-11-01',
  expiresOn: '2027-11-01',
  status: 'active',
  recallReason: null,
  recalledBy: null,
  recalledAt: null,
  createdBy: userId,
  createdAt: '2026-11-25T10:30:00.000Z',
  onHand: 12,
};

const financeAccounts = [
  {
    id: financeCashAccountId,
    code: '1010',
    name: 'Caisse principale',
    accountType: 'asset',
    isActive: true,
    createdAt: '2026-11-25T10:00:00.000Z',
  },
  {
    id: financeExpenseAccountId,
    code: '6010',
    name: 'Fournitures',
    accountType: 'expense',
    isActive: true,
    createdAt: '2026-11-25T10:00:00.000Z',
  },
];

const financeBudget = {
  id: financeBudgetId,
  code: 'BUDGET-2026',
  name: 'Fournitures 2026',
  accountId: financeExpenseAccountId,
  periodStart: '2026-01-01',
  periodEnd: '2026-12-31',
  amount: '15000.00',
  actualAmount: '125.50',
  availableAmount: '14874.50',
};

const financeJournalLine = {
  id: financeJournalLineId,
  lineNumber: 1,
  accountId: financeExpenseAccountId,
  budgetId: financeBudgetId,
  accountCode: '6010',
  accountName: 'Fournitures',
  debit: '125.50',
  credit: '0.00',
  description: 'Achat de fournitures',
};

const financeJournal = {
  id: financeJournalId,
  tenant_id: tenantId,
  transactionDate: '2026-11-14',
  currency: 'XOF',
  description: 'Facture fournisseur',
  idempotencyKey: 'mock-finance-journal-key',
  status: 'posted',
  createdBy: userId,
  createdAt: '2026-11-14T10:00:00.000Z',
  postedAt: '2026-11-14T10:00:00.000Z',
  lines: [
    financeJournalLine,
    {
      ...financeJournalLine,
      id: '26262626-2626-4626-8626-262626262626',
      lineNumber: 2,
      accountId: financeCashAccountId,
      budgetId: null,
      accountCode: '1010',
      accountName: 'Caisse principale',
      debit: '0.00',
      credit: '125.50',
    },
  ],
};

const financePaymentListItem = {
  id: financePaymentId,
  direction: 'outgoing',
  paidOn: '2026-11-14',
  currency: 'XOF',
  amount: '125.50',
  description: 'Règlement facture fournisseur',
  reference: 'FAC-2026-0001',
  cashAccountId: financeCashAccountId,
  counterAccountId: financeExpenseAccountId,
  budgetId: financeBudgetId,
  journalEntryId: financeJournalId,
  status: 'posted',
  reversalEntryId: null,
  createdAt: '2026-11-14T10:05:00.000Z',
};

const financePayment = {
  ...financePaymentListItem,
  tenant_id: tenantId,
  idempotencyKey: 'mock-finance-payment-key',
  reversalIdempotencyKey: null,
  reversalReason: null,
  reversalDate: null,
  reversedBy: null,
  createdBy: userId,
  journalEntry: financeJournal,
};

const offlineDevice = {
  id: offlineDeviceId,
  userId,
  name: 'Tablette de démonstration',
  platform: 'Android',
  clientVersion: '2.0.0',
  lastClientSequence: '1',
  lastReservedSequence: '1',
  lastSeenAt: '2026-11-25T10:15:00.000Z',
  revokedAt: null,
  createdAt: '2026-11-25T10:00:00.000Z',
};
const offlineDevices = [offlineDevice];

const offlineOutboxEvent = {
  id: '301',
  operationId: offlineOperationId,
  eventType: 'offline.operation.result',
  payload: {
    operationId: offlineOperationId,
    sequence: 1,
    commandType: 'stock.movement.record',
    status: 'applied',
    result: { entityId: stockEntryId },
  },
  createdAt: '2026-11-25T10:15:00.000Z',
};
let offlineOutboxAcknowledged = false;

const transferListItem = {
  id: transferId,
  warehouseId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  destinationWarehouseId: '14141414-1414-4141-8141-141414141414',
  sourceLocationId: locationId,
  destinationLocationId: '15151515-1515-4151-8151-151515151515',
  status: 'pending',
  reason: 'Réapprovisionnement entre entrepôts',
  createdBy: userId,
  createdAt: '2026-11-25T11:00:00.000Z',
  updatedAt: '2026-11-25T11:00:00.000Z',
  executedAt: null,
  cancelledAt: null,
};

const transfer = {
  ...transferListItem,
  idempotencyKey: 'mock-transfer-idempotency-key',
  workflowInstances: [],
  lines: [{
    id: transferLineId,
    productId,
    lotId: null,
    lotNumber: null,
    quantity: 2,
    createdAt: '2026-11-25T11:00:00.000Z',
  }],
};

const workflowDefinition = {
  id: workflowDefinitionId,
  code: 'DEMO_APPROVAL',
  name: 'Approbation de démonstration',
  subjectType: 'PURCHASE_REQUEST',
  initialState: 'draft',
  createdBy: userId,
  createdAt: '2026-11-20T08:00:00.000Z',
  transitions: [
    {
      fromState: 'draft',
      toState: 'pending',
      requiredPermission: 'workflow:transition',
      requiresDifferentActor: true,
    },
    {
      fromState: 'pending',
      toState: 'approved',
      requiredPermission: 'workflow:approve',
      requiresDifferentActor: true,
    },
  ],
};
const workflowDefinitions = [workflowDefinition];
const supplierInvoiceWorkflowDefinition = {
  ...workflowDefinition,
  id: '45454545-4545-4545-8545-454545454545',
  code: 'SUPPLIER_INVOICE_EXCEPTION',
  name: 'Approbation des écarts fournisseur',
  subjectType: 'SUPPLIER_INVOICE',
};
workflowDefinitions.push(supplierInvoiceWorkflowDefinition);

const workflowDueAt = '2026-11-20T10:00:00.000Z';
const workflowAssignment = {
  id: workflowAssignmentId,
  state: 'pending',
  instanceVersion: 1,
  assigneeUserId: userId,
  actorUserId: userId,
  eventType: 'assigned',
  replacesAssignmentId: null,
  deadlineAt: workflowDueAt,
  idempotencyKey: 'mock-workflow-assignment-key',
  reason: 'Affectation de démonstration',
  createdAt: '2026-11-20T09:00:00.000Z',
};

const overdueWorkflowAssignment = {
  instanceId: workflowInstanceId,
  definitionId: workflowDefinitionId,
  subjectType: 'PURCHASE_REQUEST',
  subjectId: orderId,
  state: 'pending',
  version: 1,
  assigneeUserId: userId,
  dueAt: workflowDueAt,
};

let workflowInstance = {
  id: workflowInstanceId,
  definitionId: workflowDefinitionId,
  subjectType: 'PURCHASE_REQUEST',
  subjectId: orderId,
  state: 'pending',
  metadata: {},
  version: 1,
  createdBy: '29292929-2929-4929-8929-292929292929',
  createdAt: '2026-11-20T08:30:00.000Z',
  updatedAt: '2026-11-20T09:00:00.000Z',
  actions: [],
  assignments: [workflowAssignment],
  currentAssignment: workflowAssignment,
};

function respond(response, status, payload) {
  response.writeHead(status, {
    'Access-Control-Allow-Origin': webOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Content-Type': 'application/json; charset=utf-8',
    Vary: 'Origin',
  });
  response.end(payload === null ? '' : JSON.stringify(payload));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.setEncoding('utf8');
    request.on('data', (chunk) => {
      body += chunk;
    });
    request.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
    request.on('error', reject);
  });
}

function paginated(items) {
  return {
    items,
    page: 1,
    pageSize: 25,
    totalItems: items.length,
    totalPages: 1,
  };
}

function mockInvoiceAmountMinorUnits(quantity, unitPrice) {
  const decimalUnits = (value) => BigInt(String(value).replace(".", ""));
  return (decimalUnits(quantity) * decimalUnits(unitPrice) + 50_000n) / 100_000n;
}

function formatMockMinorUnits(value) {
  return `${value / 100n}.${String(value % 100n).padStart(2, "0")}`;
}

const orderListItem = {
  id: orderId,
  requestId: '88888888-8888-4888-8888-888888888888',
  quoteId: '99999999-9999-4999-8999-999999999999',
  supplierId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  supplierName: 'Fournisseur de démonstration',
  orderNumber: 'BC-2026-001',
  currency: 'XOF',
  totalAmount: '12.0000',
  createdAt: '2026-11-25T10:00:00.000Z',
};

const order = {
  ...orderListItem,
  supplierCode: 'FOURN-001',
  supplierName: 'Fournisseur de démonstration',
  idempotencyKey: 'mock-order-idempotency-key',
  createdBy: userId,
  lines: [{
    id: orderLineId,
    requestLineId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    productId,
    lineNumber: 1,
    description: 'Carton de fournitures',
    quantity: '5.000',
    unit: 'unit',
    unitPrice: '12.0000',
  }],
};

const supplierListItems = [
  {
    id: order.supplierId,
    code: 'FOURN-001',
    name: 'Fournisseur de démonstration',
    email: 'contact@fournisseur.example.test',
    phone: '+221 33 000 00 00',
    registrationNumber: 'REG-2026-001',
    isActive: true,
    version: 1,
    createdAt: '2026-11-25T10:00:00.000Z',
  },
  {
    id: inactiveSupplierId,
    code: 'FOURN-002',
    name: 'Fournisseur inactif',
    email: null,
    phone: null,
    registrationNumber: null,
    isActive: false,
    version: 1,
    createdAt: '2026-11-25T10:00:00.000Z',
  },
];

const supplierInvoiceListItem = {
  id: supplierInvoiceId,
  purchaseOrderId: orderId,
  supplierId: order.supplierId,
  invoiceNumber: 'FAC-2026-001',
  invoiceDate: '2026-11-25',
  currency: 'XOF',
  totalAmount: '14.00',
  status: 'exception_pending',
  exceptionApprovalInstanceId: workflowInstanceId,
  createdAt: '2026-11-25T10:00:00.000Z',
};

const supplierInvoice = {
  ...supplierInvoiceListItem,
  idempotencyKey: 'mock-supplier-invoice-key',
  exceptionApprovalDefinitionId: workflowDefinitionId,
  exceptionApprovalState: 'pending',
  acceptedBy: null,
  acceptedAt: null,
  createdBy: userId,
  lines: [{
    id: supplierInvoiceLineId,
    purchaseOrderLineId: orderLineId,
    lineNumber: 1,
    description: 'Carton de fournitures',
    quantityInvoiced: '1.000',
    unitPrice: '14.0000',
    lineAmount: '14.00',
    orderedUnitPrice: '12.0000',
  }],
};
const createdSupplierInvoices = [];

const purchaseRequestListItem = {
  id: purchaseRequestId,
  code: 'DA-2026-001',
  title: 'Fournitures de bureau',
  currency: 'XOF',
  status: 'awarded',
  approvalState: 'approved',
  createdBy: userId,
  createdAt: '2026-11-25T09:00:00.000Z',
};

const purchaseRequests = [purchaseRequestListItem];

const purchaseRequest = {
  ...purchaseRequestListItem,
  description: 'Demande de fournitures pour le service administratif.',
  requiredBy: '2026-12-15',
  idempotencyKey: 'mock-purchase-request-key',
  approvalInstanceId: workflowInstanceId,
  approvalDefinitionId: workflowDefinitionId,
  awardedQuoteId: purchaseQuoteId,
  purchaseOrderId: orderId,
  purchaseOrderNumber: order.orderNumber,
  updatedAt: '2026-11-25T10:00:00.000Z',
  lines: [{
    id: purchaseRequestLineId,
    lineNumber: 1,
    productId,
    description: 'Carton de fournitures',
    quantity: '2.000',
    unit: 'unit',
    estimatedUnitPrice: '130.0000',
    specifications: {},
  }],
};

const purchaseRequestQuoteComparison = {
  requestId: purchaseRequestId,
  currency: 'XOF',
  quotes: [{
    id: purchaseQuoteId,
    supplierId: order.supplierId,
    supplierCode: 'FOURN-001',
    supplierName: 'Fournisseur de démonstration',
    quoteReference: 'OFFRE-2026-001',
    currency: 'XOF',
    deliveryDays: 2,
    status: 'awarded',
    totalAmount: '250.0000000',
    lines: [{
      requestLineId: purchaseRequestLineId,
      lineNumber: 1,
      description: 'Carton de fournitures',
      quantity: '2.000',
      unitPrice: '125.0000',
      lineTotal: '250.0000000',
    }],
  }],
};

const purchaseRequestDetails = new Map([[purchaseRequestId, purchaseRequest]]);
const purchaseRequestComparisons = new Map([[purchaseRequestId, purchaseRequestQuoteComparison]]);

const location = {
  id: locationId,
  warehouse_id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  warehouse_code: 'DEPOT-01',
  code: 'R-01',
  name: 'Réserve principale',
  is_active: true,
  is_virtual: false,
  created_at: '2026-12-02T00:00:00.000Z',
  updated_at: '2026-12-02T00:00:00.000Z',
  version: 1,
};

const stockLocations = [location, ...Array.from({ length: 25 }, (_, index) => {
  const number = String(index + 1).padStart(3, '0');
  return {
    id: `${String(index + 101).padStart(8, '0')}-0000-4000-8000-000000000000`,
    warehouse_id: location.warehouse_id,
    warehouse_code: location.warehouse_code,
    code: `LOC-${number}`,
    name: `Emplacement ${number}`,
    is_active: false,
    is_virtual: index === 0,
    created_at: '2026-12-02T00:00:00.000Z',
    updated_at: '2026-12-02T00:00:00.000Z',
    version: 1,
  };
})];
const stockWarehouses = Array.from({ length: 26 }, (_, index) => {
  const number = String(index + 1).padStart(3, '0');
  return {
    id: `${String(index + 1).padStart(8, '0')}-0000-4000-8000-000000000000`,
    code: `WH-${number}`,
    name: `Entrepôt ${number}`,
    is_active: (index + 1) % 2 === 1,
    created_at: '2026-12-02T00:00:00.000Z',
    updated_at: '2026-12-02T00:00:00.000Z',
    version: 1,
  };
});
const stockProducts = [stockProduct];

const recoveryCodes = [
  'A1B2-C3D4-E5F6-A7B8-C9D0',
  'B1C2-D3E4-F5A6-B7C8-D9E0',
  'C1D2-E3F4-A5B6-C7D8-E9F0',
  'D1E2-F3A4-B5C6-D7E8-F9A0',
  'E1F2-A3B4-C5D6-E7F8-A9B0',
  'F1A2-B3C4-D5E6-F7A8-B9C0',
  '1A2B-3C4D-5E6F-7A8B-9C0D',
  '2A3B-4C5D-6E7F-8A9B-0C1D',
  '3A4B-5C6D-7E8F-9A0B-1C2D',
  '4A5B-6C7D-8E9F-0A1B-2C3D',
];

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  if (request.method === 'OPTIONS') {
    respond(response, 204, null);
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/health') {
    respond(response, 200, { status: 'ok', database: 'up', uptime: 42.5 });
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/auth/login') {
    const body = await readJson(request);
    const isMfaEnrollment = body.email === 'mfa@example.test';
    const isProcurementViewer = body.email === 'viewer@example.test';
    const isRequestViewer = body.email === 'request-viewer@example.test';
    const isInvoiceViewer = body.email === 'invoice@example.test';
    const isInvoiceCreator = body.email === 'invoice-create@example.test';
    const isInvoiceApprover = body.email === 'invoice-approver@example.test';
    const isApiKeyAdmin = body.email === 'api-key-admin@example.test';
    const isUserAdmin = body.email === 'user-admin@example.test';
    const isStockViewer = body.email === 'stock@example.test';
    const isWorkflowViewer = body.email === 'workflow@example.test';
    const isWorkflowOperator = body.email === 'workflow-operator@example.test';
    const isWorkflowManager = body.email === 'workflow-manager@example.test';
    const isFinanceViewer = body.email === 'finance@example.test';
    const isFinanceManager = body.email === 'finance-manager@example.test';
    const isOfflineManager = body.email === 'offline@example.test';
    const user = {
      id: userId,
      tenantId,
      email: body.email,
      displayName: isProcurementViewer || isRequestViewer || isInvoiceViewer || isInvoiceCreator || isInvoiceApprover || isApiKeyAdmin || isUserAdmin || isStockViewer || isWorkflowViewer || isWorkflowOperator || isWorkflowManager || isFinanceViewer || isFinanceManager || isOfflineManager
        ? 'Lecteur de démonstration'
        : 'Agent de démonstration',
      roles: isStockViewer
        ? ['STOCK_VIEWER']
        : isInvoiceViewer || isInvoiceCreator || isInvoiceApprover
          ? ['PROCUREMENT_INVOICE_VIEWER']
        : isApiKeyAdmin
          ? ['ORG_ADMIN']
        : isUserAdmin
          ? ['ORG_ADMIN']
        : isWorkflowViewer
        ? ['WORKFLOW_MANAGER']
        : isWorkflowOperator
          ? ['WORKFLOW_MANAGER']
        : isWorkflowManager
          ? ['WORKFLOW_MANAGER']
        : isFinanceViewer
          ? ['FINANCE_VIEWER']
          : isFinanceManager
            ? ['FINANCE_MANAGER']
          : isOfflineManager
            ? ['ORG_ADMIN']
        : ['PROCUREMENT_MANAGER'],
      permissions: isRequestViewer
        ? ['procurement:read']
        : isProcurementViewer
        ? ['procurement:orders:read', 'procurement:receipts:read']
        : isInvoiceViewer
          ? ['procurement:invoices:read']
          : isInvoiceCreator
            ? ['procurement:invoices:read', 'procurement:invoices:create', 'procurement:orders:read', 'workflow:read']
          : isInvoiceApprover
            ? ['procurement:invoices:read', 'procurement:invoices:exceptions:accept']
          : isApiKeyAdmin
            ? ['api-keys:manage', 'stock:read', 'procurement:orders:read']
          : isUserAdmin
            ? ['users:create', 'users:read', 'users:update', 'auth:mfa:manage', 'users:mfa:recover', 'users:recover']
        : isStockViewer
        ? ['auth:read', 'stock:read', 'transfers:read', 'lots:read']
        : isWorkflowViewer
          ? ['workflow:read']
          : isWorkflowOperator
            ? ['workflow:read', 'workflow:transition', 'workflow:approve']
          : isWorkflowManager
            ? ['workflow:read', 'workflow:create', 'workflow:assign', 'workflow:delegate', 'workflow:transition', 'workflow:approve']
          : isFinanceViewer
            ? [
              'finance:accounts:read',
              'finance:budgets:read',
              'finance:journals:read',
              'finance:payments:read',
            ]
            : isFinanceManager
              ? ['finance:accounts:read', 'finance:accounts:create', 'finance:budgets:read', 'finance:budgets:create', 'finance:journals:read', 'finance:journals:create']
              .concat(['finance:payments:read', 'finance:payments:create', 'finance:payments:reverse'])
            : isOfflineManager
              ? ['stock:read', 'stock:create', 'offline:sync', 'offline:devices:manage']
            : permissions,
    };
    currentPrincipal = {
      ...user,
      sub: user.id,
      mfaEnrollmentRequired: isMfaEnrollment,
      authenticationMethod: 'password',
    };
    respond(response, 200, {
      accessToken: 'mock-access-token',
      expiresIn: 300,
      refreshToken: 'mock-refresh-token',
      refreshExpiresAt: '2026-12-09T10:00:00.000Z',
      mfaEnrollmentRequired: isMfaEnrollment,
      user,
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/auth/me') {
    if (!currentPrincipal || request.headers.authorization !== 'Bearer mock-access-token') {
      respond(response, 401, { code: 'UNAUTHORIZED', message: 'Authentification requise.' });
      return;
    }
    respond(response, 200, currentPrincipal);
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/auth/users') {
    if (!currentPrincipal?.permissions.includes('users:create')) {
      respond(response, 403, { code: 'FORBIDDEN', message: 'Permission users:create requise.' });
      return;
    }
    const body = await readJson(request);
    const created = {
      id: '48484848-4848-4848-8848-484848484848',
      tenant_id: tenantId,
      email: body.email.toLowerCase(),
      display_name: body.displayName,
      created_at: new Date().toISOString(),
      roles: [body.role],
    };
    respond(response, 201, created);
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/auth/users') {
    if (!currentPrincipal?.permissions.includes('users:read')) {
      respond(response, 403, { code: 'FORBIDDEN', message: 'Permission users:read requise.' });
      return;
    }
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') || 25)));
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const active = url.searchParams.get('isActive');
    const all = Array.from({ length: 31 }, (_, index) => ({
      id: `56565656-5656-4656-8656-${String(index + 1).padStart(12, '0')}`,
      email: `user${String(index + 1).padStart(2, '0')}@example.test`,
      display_name: `Utilisateur ${index + 1}`,
      is_active: index !== 4,
      version: 1,
      created_at: '2026-12-01T10:00:00.000Z',
      roles: [index === 0 ? 'ORG_ADMIN' : 'STOCK_VIEWER'],
    }));
    const filtered = all.filter((item) => (!search || `${item.email} ${item.display_name}`.toLowerCase().includes(search))
      && (active === null || String(item.is_active) === active));
    const offset = (page - 1) * limit;
    respond(response, 200, {
      data: filtered.slice(offset, offset + limit),
      pagination: { page, limit, total: filtered.length, pages: filtered.length ? Math.ceil(filtered.length / limit) : 0 },
    });
    return;
  }

  if (request.method === 'PATCH' && url.pathname.startsWith('/api/v1/auth/users/')) {
    if (!currentPrincipal?.permissions.includes('users:update')) {
      respond(response, 403, { code: 'FORBIDDEN', message: 'Permission users:update requise.' });
      return;
    }
    const body = await readJson(request);
    const userId = url.pathname.split('/').at(-1);
    const updated = {
      id: userId,
      email: 'user01@example.test',
      display_name: body.displayName || 'Utilisateur 1',
      is_active: body.isActive === undefined ? true : body.isActive,
      version: body.expectedVersion + 1,
      created_at: '2026-12-01T10:00:00.000Z',
      roles: ['STOCK_VIEWER'],
    };
    respond(response, 200, updated);
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/auth/users/password-recovery') {
    if (!currentPrincipal?.permissions.includes('users:recover')) {
      respond(response, 403, { code: 'FORBIDDEN', message: 'Permission users:recover requise.' });
      return;
    }
    await readJson(request);
    const recoveryToken = randomBytes(32).toString('base64url');
    respond(response, 200, {
      recoveryToken,
      expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    });
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/auth/password-recovery/complete') {
    const body = await readJson(request);
    if (!/^[A-Za-z0-9_-]{43}$/.test(body.recoveryToken || '')) {
      respond(response, 401, { code: 'INVALID_PASSWORD_RECOVERY', message: 'Jeton de récupération non valide.' });
      return;
    }
    respond(response, 200, { recovered: true, sessionsRevoked: true });
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/auth/logout') {
    respond(response, 200, { loggedOut: true });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/auth/api-keys') {
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') || 25)));
    const offset = (page - 1) * limit;
    respond(response, 200, {
      data: apiKeyList.slice(offset, offset + limit),
      pagination: {
        page,
        limit,
        total: apiKeyList.length,
        pages: Math.ceil(apiKeyList.length / limit),
      },
    });
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/auth/api-keys') {
    const body = await readJson(request);
    const id = '85858585-8585-4585-8585-858585858585';
    const apiKey = `sigasp_test_once_${Date.now()}`;
    apiKeyList.unshift({ id, name: body.name, permissions: body.permissions, created_at: new Date().toISOString(), expires_at: new Date(Date.now() + body.expiresInDays * 86400000).toISOString(), last_used_at: null, revoked_at: null });
    respond(response, 201, { id, name: body.name, permissions: body.permissions, expiresAt: new Date(Date.now() + body.expiresInDays * 86400000).toISOString(), apiKey });
    return;
  }

  const apiKeyRevoke = url.pathname.match(/^\/api\/v1\/auth\/api-keys\/([^/]+)\/revoke$/);
  if (request.method === 'POST' && apiKeyRevoke) {
    await readJson(request);
    const key = apiKeyList.find((item) => item.id === apiKeyRevoke[1]);
    if (key) key.revoked_at = new Date().toISOString();
    respond(response, 200, { revoked: true });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/auth/mfa/policy') {
    respond(response, 200, { requiredRoles: ['ORG_ADMIN'] });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/auth/mfa/recovery-requests') {
    respond(response, 200, mfaRecoveryRequests);
    return;
  }

  if (request.method === 'POST'
    && /^\/api\/v1\/auth\/users\/[^/]+\/mfa\/recovery-requests$/.test(url.pathname)) {
    await readJson(request);
    respond(response, 201, {
      requestId: '49494949-4949-4949-8949-494949494949',
      approvalRequired: true,
      expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
    });
    return;
  }

  if (request.method === 'POST'
    && /^\/api\/v1\/auth\/mfa\/recovery-requests\/[^/]+\/approve$/.test(url.pathname)) {
    await readJson(request);
    respond(response, 200, { mfaReset: true, sessionsRevoked: true });
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/auth/mfa/enrollment') {
    await readJson(request);
    respond(response, 200, {
      secret: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',
      provisioningUri: 'otpauth://totp/SIGASP?secret=ABCDEFGHIJKLMNOPQRSTUVWXYZ234567&issuer=SIGASP',
      enrollmentExpiresAt: new Date(Date.now() + 300_000).toISOString(),
    });
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/auth/mfa/enable') {
    await readJson(request);
    respond(response, 200, { enabled: true, recoveryCodes });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/procurement/orders') {
    respond(response, 200, paginated([orderListItem]));
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/procurement/invoices') {
    const body = await readJson(request);
    const created = {
      id: '46464646-4646-4646-8646-464646464646',
      purchaseOrderId: body.purchaseOrderId,
      supplierId: order.supplierId,
      invoiceNumber: body.invoiceNumber,
      invoiceDate: body.invoiceDate,
      currency: body.currency,
      totalAmount: formatMockMinorUnits(body.lines.reduce(
        (total, line) => total + mockInvoiceAmountMinorUnits(line.quantityInvoiced, line.unitPrice),
        0n,
      )),
      status: 'matched',
      exceptionApprovalInstanceId: null,
      exceptionApprovalState: null,
      createdBy: userId,
      lines: body.lines.map((line, index) => ({
        id: `47474747-4747-4747-8747-${String(index + 1).padStart(12, '0')}`,
        purchaseOrderLineId: line.purchaseOrderLineId,
        lineNumber: index + 1,
        description: order.lines.find((item) => item.id === line.purchaseOrderLineId)?.description || 'Ligne de facture',
        quantityInvoiced: line.quantityInvoiced,
        unitPrice: line.unitPrice,
        lineAmount: formatMockMinorUnits(mockInvoiceAmountMinorUnits(line.quantityInvoiced, line.unitPrice)),
        orderedUnitPrice: order.lines.find((item) => item.id === line.purchaseOrderLineId)?.unitPrice || line.unitPrice,
      })),
    };
    createdSupplierInvoices.unshift(created);
    respond(response, 201, created);
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/procurement/suppliers') {
    const active = url.searchParams.get('active');
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const suppliers = supplierListItems.filter((supplier) => (
      (!active || String(supplier.isActive) === active)
      && (!search
        || `${supplier.code} ${supplier.name} ${supplier.email || ''}`.toLowerCase().includes(search))
    ));
    respond(response, 200, paginated(suppliers));
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/procurement/suppliers') {
    const body = await readJson(request);
    const supplier = {
      id: '39393939-3939-4939-8939-393939393939', ...body,
      email: body.email || null, phone: body.phone || null,
      registrationNumber: body.registrationNumber || null,
      isActive: true, version: 1, createdAt: new Date().toISOString(),
    };
    supplierListItems.push(supplier);
    respond(response, 201, supplier);
    return;
  }

  const supplierMutation = url.pathname.match(/^\/api\/v1\/procurement\/suppliers\/([^/]+)$/);
  if (supplierMutation && request.method === 'PATCH') {
    const supplier = supplierListItems.find((item) => item.id === supplierMutation[1]);
    const body = await readJson(request);
    if (!supplier || body.expectedVersion !== supplier.version) {
      respond(response, 409, { code: 'PROCUREMENT_SUPPLIER_VERSION_CONFLICT', message: 'Version obsolète.' });
      return;
    }
    Object.assign(supplier, body, { version: supplier.version + 1, updatedAt: new Date().toISOString() });
    delete supplier.expectedVersion;
    respond(response, 200, supplier);
    return;
  }

  if (supplierMutation && request.method === 'DELETE') {
    const supplier = supplierListItems.find((item) => item.id === supplierMutation[1]);
    if (!supplier || Number(url.searchParams.get('expectedVersion')) !== supplier.version) {
      respond(response, 409, { code: 'PROCUREMENT_SUPPLIER_VERSION_CONFLICT', message: 'Version obsolète.' });
      return;
    }
    supplier.isActive = false;
    supplier.version += 1;
    respond(response, 200, supplier);
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/procurement/requests') {
    const body = await readJson(request);
    const id = '49494949-4949-4949-8949-494949494949';
    const created = {
      id,
      code: body.code,
      title: body.title,
      description: body.description || '',
      currency: body.currency,
      status: 'open',
      approvalState: null,
      requiredBy: body.requiredBy || null,
      idempotencyKey: body.idempotencyKey,
      createdBy: userId,
      createdAt: new Date().toISOString(),
      lines: body.lines.map((line, index) => ({
        id: `50505050-5050-4050-8050-${String(index + 1).padStart(12, '0')}`,
        lineNumber: index + 1,
        productId: line.productId || null,
        description: line.description,
        quantity: line.quantity,
        unit: line.unit || 'unit',
        estimatedUnitPrice: line.estimatedUnitPrice || null,
      })),
    };
    purchaseRequests.unshift({
      id,
      code: created.code,
      title: created.title,
      currency: created.currency,
      status: created.status,
      approvalState: created.approvalState,
      createdBy: userId,
      createdAt: created.createdAt,
    });
    purchaseRequestDetails.set(id, created);
    purchaseRequestComparisons.set(id, { requestId: id, currency: created.currency, quotes: [] });
    respond(response, 201, created);
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/procurement/requests') {
    const status = url.searchParams.get('status');
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const requests = purchaseRequests.filter((item) => (
      (!status || item.status === status)
      && (!search || `${item.code} ${item.title}`.toLowerCase().includes(search))
    ));
    respond(response, 200, paginated(requests));
    return;
  }

  const quoteRequestRoute = url.pathname.match(/^\/api\/v1\/procurement\/requests\/([^/]+)\/quotes$/);
  if (request.method === 'POST' && quoteRequestRoute) {
    const requestId = quoteRequestRoute[1];
    const body = await readJson(request);
    const purchase = purchaseRequestDetails.get(requestId);
    if (!purchase || purchase.status !== 'open') {
      respond(response, 409, { code: 'PROCUREMENT_REQUEST_NOT_OPEN', message: 'Request not open.' });
      return;
    }
    const supplier = supplierListItems.find((item) => item.id === body.supplierId && item.isActive);
    if (!supplier) {
      respond(response, 404, { code: 'PROCUREMENT_SUPPLIER_NOT_FOUND', message: 'Supplier unavailable.' });
      return;
    }
    const quote = {
      id: '53535353-5353-4353-8353-535353535353',
      requestId,
      supplierId: supplier.id,
      quoteReference: body.quoteReference,
      currency: body.currency,
      deliveryDays: body.deliveryDays,
      status: 'submitted',
      idempotencyKey: body.idempotencyKey,
      createdBy: userId,
      awardedAt: null,
      createdAt: new Date().toISOString(),
      lines: body.lines.map((line) => ({
        requestLineId: line.requestLineId,
        unitPrice: line.unitPrice,
        notes: line.notes || '',
      })),
    };
    const comparison = purchaseRequestComparisons.get(requestId);
    comparison.quotes.push({
      id: quote.id,
      supplierId: supplier.id,
      supplierCode: supplier.code,
      supplierName: supplier.name,
      quoteReference: quote.quoteReference,
      currency: quote.currency,
      deliveryDays: quote.deliveryDays,
      status: quote.status,
      totalAmount: '375.6250000',
      lines: body.lines.map((line) => ({
        requestLineId: line.requestLineId,
        lineNumber: purchase.lines.find((item) => item.id === line.requestLineId)?.lineNumber || 1,
        description: purchase.lines.find((item) => item.id === line.requestLineId)?.description || '',
        quantity: purchase.lines.find((item) => item.id === line.requestLineId)?.quantity || '0.000',
        unitPrice: line.unitPrice,
        lineTotal: '375.6250000',
      })),
    });
    respond(response, 201, quote);
    return;
  }

  const awardRequestRoute = url.pathname.match(/^\/api\/v1\/procurement\/requests\/([^/]+)\/award$/);
  if (request.method === 'POST' && awardRequestRoute) {
    const requestId = awardRequestRoute[1];
    const body = await readJson(request);
    const purchase = purchaseRequestDetails.get(requestId);
    const comparison = purchaseRequestComparisons.get(requestId);
    const selected = comparison?.quotes.find((quote) => quote.id === body.quoteId && quote.status === 'submitted');
    if (!purchase || purchase.status !== 'open' || !selected) {
      respond(response, 409, { code: 'PROCUREMENT_QUOTE_NOT_FOUND', message: 'Quote unavailable.' });
      return;
    }
    purchase.status = 'awarded';
    purchase.awardedQuoteId = selected.id;
    purchase.purchaseOrderId = orderId;
    purchase.purchaseOrderNumber = order.orderNumber;
    selected.status = 'awarded';
    for (const quote of comparison.quotes) {
      if (quote.id !== selected.id && quote.status === 'submitted') quote.status = 'rejected';
    }
    respond(response, 201, { ...purchase, idempotencyKey: body.idempotencyKey });
    return;
  }

  const comparisonRoute = url.pathname.match(/^\/api\/v1\/procurement\/requests\/([^/]+)\/quote-comparison$/);
  if (request.method === 'GET' && comparisonRoute) {
    respond(response, 200, purchaseRequestComparisons.get(comparisonRoute[1]) || { requestId: comparisonRoute[1], currency: 'XOF', quotes: [] });
    return;
  }

  const requestDetailRoute = url.pathname.match(/^\/api\/v1\/procurement\/requests\/([^/]+)$/);
  if (request.method === 'GET' && requestDetailRoute) {
    const detail = purchaseRequestDetails.get(requestDetailRoute[1]);
    respond(response, detail ? 200 : 404, detail || { code: 'NOT_FOUND', message: 'Request not found.' });
    return;
  }

  if (request.method === 'GET' && url.pathname === `/api/v1/procurement/orders/${orderId}`) {
    respond(response, 200, order);
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/procurement/receipts') {
    const page = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('pageSize') || 25);
    const purchaseOrderId = url.searchParams.get('purchaseOrderId');
    const receipts = Array.from({ length: 26 }, (_, index) => ({
      id: `abababab-abab-4bab-8bab-${String(index + 1).padStart(12, '0')}`,
      purchaseOrderId: orderId,
      receiptNumber: `REC-MOCK-${String(index + 1).padStart(3, '0')}`,
      receivedOn: '2026-11-25',
      createdAt: '2026-11-25T10:00:00.000Z',
    })).filter((receipt) => !purchaseOrderId || receipt.purchaseOrderId === purchaseOrderId);
    const offset = (page - 1) * pageSize;
    respond(response, 200, {
      items: receipts.slice(offset, offset + pageSize),
      page,
      pageSize,
      totalItems: receipts.length,
      totalPages: Math.ceil(receipts.length / pageSize),
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/procurement/invoices') {
    const status = url.searchParams.get('status');
    const purchaseOrderFilter = url.searchParams.get('purchaseOrderId');
    const invoices = [supplierInvoiceListItem, ...createdSupplierInvoices].filter((invoice) => (
      (!status || invoice.status === status)
      && (!purchaseOrderFilter || invoice.purchaseOrderId === purchaseOrderFilter)
    ));
    respond(response, 200, paginated(invoices));
    return;
  }

  if (request.method === 'GET'
    && /^\/api\/v1\/procurement\/invoices\/[^/]+$/.test(url.pathname)) {
    const requestedInvoiceId = url.pathname.split('/').at(-1);
    const selectedInvoice = createdSupplierInvoices.find((invoice) => invoice.id === requestedInvoiceId)
      || (requestedInvoiceId === supplierInvoiceId ? supplierInvoice : null);
    if (!selectedInvoice) {
      respond(response, 404, { code: 'NOT_FOUND', message: 'Invoice not found.' });
      return;
    }
    const isApprover = currentPrincipal?.email === 'invoice-approver@example.test';
    respond(response, 200, {
      ...selectedInvoice,
      exceptionApprovalState: isApprover && requestedInvoiceId === supplierInvoiceId
        ? 'approved'
        : selectedInvoice.exceptionApprovalState,
    });
    return;
  }

  if (request.method === 'POST'
    && url.pathname === `/api/v1/procurement/invoices/${supplierInvoiceId}/accept-exception`) {
    Object.assign(supplierInvoice, {
      status: 'exception_accepted',
      exceptionApprovalState: 'approved',
      acceptedBy: userId,
      acceptedAt: new Date().toISOString(),
    });
    Object.assign(supplierInvoiceListItem, { status: 'exception_accepted' });
    respond(response, 201, supplierInvoice);
    return;
  }

  const stockMasterRoute = url.pathname.match(/^\/api\/v1\/stock\/(products|warehouses|locations)(?:\/([^/]+))?$/);
  if (stockMasterRoute && request.method === 'POST' && !stockMasterRoute[2]) {
    const body = await readJson(request);
    const type = stockMasterRoute[1];
    const id = `49494949-4949-4949-8949-${String(Date.now()).slice(-12)}`;
    const now = new Date().toISOString();
    if (type === 'products') {
      const item = { id, sku: body.sku, name: body.name, description: body.description || '',
        unit: body.unit || 'unit', isActive: true, lotTrackingEnabled: body.lotTrackingEnabled || false,
        expiryTrackingEnabled: body.expiryTrackingEnabled || false, createdAt: now, updatedAt: now, version: 1 };
      stockProducts.push(item);
      respond(response, 201, { id, tenant_id: tenantId, sku: item.sku, name: item.name,
        description: item.description, unit: item.unit, is_active: true,
        lot_tracking_enabled: item.lotTrackingEnabled, expiry_tracking_enabled: item.expiryTrackingEnabled,
        created_at: now, updated_at: now, version: 1 });
      return;
    }
    if (type === 'warehouses') {
      const item = { id, code: body.code.toUpperCase(), name: body.name, is_active: true,
        created_at: now, updated_at: now, version: 1 };
      stockWarehouses.push(item);
      respond(response, 201, { id, tenant_id: tenantId, ...item });
      return;
    }
    const parent = stockWarehouses.find((item) => item.id === body.warehouseId);
    const item = { id, warehouse_id: body.warehouseId, warehouse_code: parent?.code || 'WH-NEW',
      code: body.code.toUpperCase(), name: body.name, is_active: true, is_virtual: false,
      created_at: now, updated_at: now, version: 1 };
    stockLocations.push(item);
    respond(response, 201, { id, tenant_id: tenantId, ...item });
    return;
  }
  if (stockMasterRoute && stockMasterRoute[2] && ['PATCH', 'DELETE'].includes(request.method)) {
    const type = stockMasterRoute[1];
    const target = type === 'products' ? stockProducts : type === 'warehouses' ? stockWarehouses : stockLocations;
    const item = target.find((entry) => entry.id === stockMasterRoute[2]);
    const body = request.method === 'PATCH' ? await readJson(request) : {};
    const expectedVersion = request.method === 'PATCH'
      ? body.expectedVersion : Number(url.searchParams.get('expectedVersion'));
    if (!item || expectedVersion !== item.version) {
      respond(response, 409, { code: 'STOCK_MASTER_VERSION_CONFLICT', message: 'Version obsolète.' });
      return;
    }
    if (request.method === 'PATCH') {
      if (Object.hasOwn(body, 'name')) item.name = body.name;
      if (Object.hasOwn(body, 'description')) item.description = body.description;
      if (Object.hasOwn(body, 'isActive')) {
        if (type === 'products') item.isActive = body.isActive;
        else item.is_active = body.isActive;
      }
    } else if (type === 'products') item.isActive = false;
    else item.is_active = false;
    item.version += 1;
    item.updatedAt = new Date().toISOString();
    item.updated_at = item.updatedAt;
    respond(response, 200, item);
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/stock/locations') {
    const locations = [...stockLocations].sort((first, second) => first.code.localeCompare(second.code));
    const activeFilter = url.searchParams.get('isActive');
    const filteredLocations = activeFilter === null
      ? locations
      : locations.filter((stockLocation) => stockLocation.is_active === (activeFilter === 'true'));
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize') || 25)));
    const offset = (page - 1) * pageSize;
    respond(response, 200, {
      items: filteredLocations.slice(offset, offset + pageSize),
      page,
      pageSize,
      totalItems: filteredLocations.length,
      totalPages: Math.ceil(filteredLocations.length / pageSize),
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/stock/products') {
    respond(response, 200, paginated(stockProducts));
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/stock/warehouses') {
    const warehouses = stockWarehouses;
    const activeFilter = url.searchParams.get('isActive');
    const filteredWarehouses = activeFilter === null
      ? warehouses
      : warehouses.filter((warehouse) => warehouse.is_active === (activeFilter === 'true'));
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize') || 25)));
    const offset = (page - 1) * pageSize;
    respond(response, 200, {
      items: filteredWarehouses.slice(offset, offset + pageSize),
      page,
      pageSize,
      totalItems: filteredWarehouses.length,
      totalPages: Math.max(1, Math.ceil(filteredWarehouses.length / pageSize)),
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/stock/movements') {
    respond(response, 200, paginated(stockMovements));
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/stock/movements') {
    const body = await readJson(request);
    const movement = {
      ...stockMovement,
      id: '81818181-8181-4181-8181-818181818181',
      productId: body.productId,
      locationId: body.locationId || locationId,
      lotId: body.lotId || null,
      operation: body.operation,
      quantity: String(body.quantity),
      reason: body.reason,
      idempotencyKey: body.idempotencyKey,
      referenceCode: body.referenceCode,
      createdAt: new Date().toISOString(),
    };
    stockMovements.unshift(movement);
    respond(response, 201, movement);
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/transfers') {
    respond(response, 200, paginated([transferListItem]));
    return;
  }

  if (request.method === 'GET' && url.pathname === `/api/v1/transfers/${transferId}`) {
    respond(response, 200, transfer);
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/workflows/definitions') {
    respond(response, 200, workflowDefinitions);
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/workflows/definitions') {
    const body = await readJson(request);
    const created = { id: '40404040-4040-4040-8040-404040404040', ...body, createdBy: userId, createdAt: new Date().toISOString() };
    workflowDefinitions.push(created);
    respond(response, 201, created);
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/workflows/instances') {
    const body = await readJson(request);
    workflowInstance = { ...workflowInstance, id: '41414141-4141-4141-8141-414141414141', definitionId: body.definitionId, subjectType: body.subjectType, subjectId: body.subjectId, state: 'draft', version: 1, metadata: body.metadata || {}, createdBy: userId, assignments: [], currentAssignment: null, actions: [] };
    respond(response, 201, workflowInstance);
    return;
  }

  if (request.method === 'GET'
    && /^\/api\/v1\/workflows\/instances\/[^/]+\/assignment-candidates$/.test(url.pathname)) {
    respond(response, 200, [{ id: workflowAssigneeId, displayName: 'Approbateur de démonstration' }]);
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/workflows/overdue') {
    respond(response, 200, [overdueWorkflowAssignment]);
    return;
  }

  if (request.method === 'GET'
    && /^\/api\/v1\/workflows\/instances\/[^/]+$/.test(url.pathname)) {
    respond(response, 200, workflowInstance);
    return;
  }

  if (request.method === 'POST'
    && url.pathname === `/api/v1/workflows/instances/${workflowInstanceId}/transitions`) {
    const body = await readJson(request);
    const action = {
      id: '30303030-3030-4030-8030-303030303030',
      fromState: workflowInstance.state,
      toState: body.toState,
      actorUserId: userId,
      reason: body.reason,
      metadata: {},
      createdAt: new Date().toISOString(),
    };
    workflowInstance = {
      ...workflowInstance,
      state: body.toState,
      version: workflowInstance.version + 1,
      updatedAt: action.createdAt,
      actions: [...workflowInstance.actions, action],
    };
    respond(response, 201, workflowInstance);
    return;
  }

  if (request.method === 'POST'
    && /^\/api\/v1\/workflows\/instances\/[^/]+\/assignments(?:\/delegate)?$/.test(url.pathname)) {
    const body = await readJson(request);
    const assignment = { id: '42424242-4242-4242-8242-424242424242', state: workflowInstance.state, instanceVersion: workflowInstance.version, assigneeUserId: body.assigneeUserId, actorUserId: userId, eventType: url.pathname.endsWith('/delegate') ? 'delegated' : 'assigned', replacesAssignmentId: workflowInstance.currentAssignment?.id || null, deadlineAt: body.dueAt || workflowInstance.currentAssignment?.deadlineAt || null, reason: body.reason, createdAt: new Date().toISOString() };
    workflowInstance = { ...workflowInstance, currentAssignment: assignment, assignments: [...workflowInstance.assignments, assignment] };
    respond(response, 201, workflowInstance);
    return;
  }

  if (request.method === 'GET'
    && url.pathname === `/api/v1/stock/products/${productId}/balance`) {
    respond(response, 200, { productId, locationId: null, balance: 27 });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/lots') {
    respond(response, 200, paginated([lotListItem]));
    return;
  }

  if (request.method === 'GET'
    && url.pathname === `/api/v1/lots/${lotId}/balance`) {
    respond(response, 200, {
      lotId,
      productId,
      locationId: url.searchParams.get('locationId'),
      balance: url.searchParams.get('locationId') ? 7 : 12,
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/finance/accounts') {
    respond(response, 200, paginated(financeAccounts));
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/finance/accounts') {
    const body = await readJson(request);
    respond(response, 201, { id: '45454545-4545-4545-8545-454545454545', ...body, isActive: true });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/finance/budgets') {
    respond(response, 200, paginated([financeBudget]));
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/finance/budgets') {
    const body = await readJson(request);
    respond(response, 201, {
      id: '31313131-3131-4131-8131-313131313131',
      ...body,
      actualAmount: '0.00',
      availableAmount: body.amount,
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/finance/journals') {
    respond(response, 200, paginated([{
      ...financeJournal,
      tenant_id: undefined,
      idempotencyKey: undefined,
    }]));
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/finance/journals') {
    const body = await readJson(request);
    const journal = {
      ...financeJournal,
      id: '46464646-4646-4646-8464-464646464646',
      transactionDate: body.transactionDate,
      currency: body.currency,
      description: body.description,
      lines: body.lines.map((line, index) => ({
        id: `47474747-4747-4747-8474-${String(index + 1).padStart(12, '0')}`,
        lineNumber: index + 1,
        ...line,
        accountCode: financeAccounts.find((account) => account.id === line.accountId)?.code || 'N/A',
        accountName: financeAccounts.find((account) => account.id === line.accountId)?.name || 'N/A',
      })),
    };
    respond(response, 201, journal);
    return;
  }

  if (request.method === 'GET' && url.pathname === `/api/v1/finance/journals/${financeJournalId}`) {
    respond(response, 200, financeJournal);
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/finance/payments') {
    respond(response, 200, paginated([financePaymentListItem]));
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/finance/payments') {
    const body = await readJson(request);
    Object.assign(financePaymentListItem, body, {
      id: financePaymentId,
      status: 'posted',
      journalEntryId: financeJournalId,
      createdAt: new Date().toISOString(),
    });
    Object.assign(financePayment, financePaymentListItem, {
      idempotencyKey: body.idempotencyKey,
      reversalIdempotencyKey: null,
      reversalReason: null,
      reversalDate: null,
      reversedBy: null,
      journalEntry: financeJournal,
    });
    respond(response, 201, financePayment);
    return;
  }

  const paymentReverseRoute = url.pathname.match(/^\/api\/v1\/finance\/payments\/([^/]+)\/reverse$/);
  if (request.method === 'POST' && paymentReverseRoute && paymentReverseRoute[1] === financePaymentId) {
    const body = await readJson(request);
    Object.assign(financePaymentListItem, {
      status: 'reversed',
      reversalEntryId: '27272727-2727-4727-8727-272727272727',
    });
    Object.assign(financePayment, {
      status: 'reversed',
      reversalEntryId: financePaymentListItem.reversalEntryId,
      reversalIdempotencyKey: body.idempotencyKey,
      reversalReason: body.reason,
      reversalDate: body.reversalDate,
      reversedBy: userId,
      reversalEntry: {
        ...financeJournal,
        id: financePaymentListItem.reversalEntryId,
        transactionDate: body.reversalDate,
        description: body.reason,
        lines: financeJournal.lines.map((line) => ({
          ...line,
          debit: line.credit,
          credit: line.debit,
          description: body.reason,
        })),
      },
    });
    respond(response, 201, financePayment);
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/offline/devices') {
    respond(response, 200, offlineDevices);
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/offline/devices') {
    const body = await readJson(request);
    const device = { ...body, id: body.deviceId, userId, lastClientSequence: '0', lastReservedSequence: '0', lastSeenAt: null, revokedAt: null, createdAt: new Date().toISOString() };
    offlineDevices.push(device);
    respond(response, 201, device);
    return;
  }

  if (request.method === 'POST' && url.pathname.startsWith('/api/v1/offline/devices/')
    && url.pathname.endsWith('/revoke')) {
    const deviceId = decodeURIComponent(url.pathname.split('/')[5]);
    const device = offlineDevices.find((item) => item.id === deviceId);
    if (device) device.revokedAt = new Date().toISOString();
    respond(response, 201, device || {});
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/offline/sync') {
    const body = await readJson(request);
    const results = body.operations.map((operation) => ({
      operationId: operation.operationId,
      sequence: operation.sequence,
      status: 'applied',
      result: { value: { id: stockEntryId } },
    }));
    respond(response, 201, {
      batchId: body.batchId,
      deviceId: body.deviceId,
      status: 'completed',
      processed: results.length,
      results,
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/offline/outbox') {
    const after = BigInt(url.searchParams.get('after') || '0');
    const pageSize = Number(url.searchParams.get('pageSize') || '50');
    const items = (offlineOutboxAcknowledged ? [] : [offlineOutboxEvent])
      .filter((event) => BigInt(event.id) > after)
      .slice(0, pageSize);
    respond(response, 200, { items, pageSize });
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/offline/outbox/ack') {
    offlineOutboxAcknowledged = true;
    respond(response, 201, { acknowledged: 1 });
    return;
  }

  if (request.method === 'GET' && url.pathname === `/api/v1/finance/payments/${financePaymentId}`) {
    respond(response, 200, financePayment);
    return;
  }

  if (request.method === 'POST'
    && url.pathname === `/api/v1/procurement/orders/${orderId}/receipts`) {
    const body = await readJson(request);
    respond(response, 201, {
      id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      purchaseOrderId: orderId,
      receiptNumber: body.receiptNumber,
      receivedOn: body.receivedOn,
      idempotencyKey: body.idempotencyKey,
      notes: body.notes,
      createdBy: userId,
      createdAt: new Date().toISOString(),
      lines: body.lines.map((line) => ({
        id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
        purchaseOrderLineId: line.purchaseOrderLineId,
        quantityReceived: line.quantityReceived,
        stockEntryId: line.locationId ? stockEntryId : null,
        locationId: line.locationId || null,
        lotId: line.lotId || null,
      })),
    });
    return;
  }

  respond(response, 404, { code: 'NOT_FOUND', message: 'Route de test inconnue.' });
});

server.on('error', (error) => {
  process.stderr.write(`Mock API indisponible: ${error.message}\n`);
  process.exitCode = 1;
});

const port = Number(process.env.MOCK_API_PORT || 3100);
server.listen(port, '127.0.0.1', () => {
  process.stdout.write(`Mock API E2E prête sur 127.0.0.1:${port}\n`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
