'use strict';

const uuid = { type: 'string', format: 'uuid' };
const date = { type: 'string', format: 'date' };
const dateTime = { type: 'string', format: 'date-time' };
const money = { type: 'string', pattern: '^\\d{1,16}(\\.\\d{1,2})?$' };
const signedMoney = { type: 'string', pattern: '^-?\\d{1,16}(\\.\\d{1,2})?$' };
const page = { type: 'integer', minimum: 1, default: 1 };
const pageSize = { type: 'integer', minimum: 1, maximum: 100, default: 25 };
const accountType = {
  type: 'string',
  enum: ['asset', 'liability', 'equity', 'revenue', 'expense'],
};
const currency = { type: 'string', minLength: 3, maxLength: 3, pattern: '^[A-Za-z]{3}$' };
const idempotencyKey = { type: 'string', minLength: 1, maxLength: 128 };
const journalStatus = { type: 'string', enum: ['posted'] };
const paymentDirection = { type: 'string', enum: ['incoming', 'outgoing'] };
const paymentStatus = { type: 'string', enum: ['posted', 'reversed'] };

const createAccountRequestSchema = {
  type: 'object',
  required: ['code', 'name', 'accountType'],
  properties: {
    code: { type: 'string', minLength: 1, maxLength: 40, pattern: '^[A-Za-z0-9._-]+$' },
    name: { type: 'string', minLength: 1, maxLength: 180 },
    accountType,
  },
};

const listAccountsQuerySchema = [
  { name: 'page', schema: page, description: 'Page number, starting at 1.' },
  { name: 'pageSize', schema: pageSize, description: 'Maximum number of accounts; at most 100.' },
  { name: 'accountType', schema: accountType, description: 'Filter by account type.' },
  { name: 'active', schema: { type: 'string', enum: ['true', 'false'] }, description: 'Filter by active status.' },
];

const createBudgetRequestSchema = {
  type: 'object',
  required: ['code', 'name', 'accountId', 'periodStart', 'periodEnd', 'amount'],
  properties: {
    code: { type: 'string', minLength: 1, maxLength: 40, pattern: '^[A-Za-z0-9._-]+$' },
    name: { type: 'string', minLength: 1, maxLength: 180 },
    accountId: uuid,
    periodStart: date,
    periodEnd: date,
    amount: { ...money, description: 'Positive amount with at most two decimal places.' },
  },
};

const listBudgetsQuerySchema = [
  { name: 'page', schema: page, description: 'Page number, starting at 1.' },
  { name: 'pageSize', schema: pageSize, description: 'Maximum number of budgets; at most 100.' },
  { name: 'accountId', schema: uuid, description: 'Filter by expense account UUID.' },
  { name: 'from', schema: date, description: 'Include periods ending on or after this date.' },
  { name: 'to', schema: date, description: 'Include periods starting on or before this date.' },
];

const journalLineRequestSchema = {
  type: 'object',
  required: ['accountId'],
  properties: {
    accountId: uuid,
    budgetId: uuid,
    debit: { ...money, default: '0' },
    credit: { ...money, default: '0' },
    description: { type: 'string', maxLength: 500, default: '' },
  },
};

const createJournalEntryRequestSchema = {
  type: 'object',
  required: ['transactionDate', 'currency', 'description', 'idempotencyKey', 'lines'],
  properties: {
    transactionDate: date,
    currency,
    description: { type: 'string', minLength: 1, maxLength: 2000 },
    idempotencyKey,
    lines: {
      type: 'array',
      minItems: 2,
      maxItems: 100,
      description: 'Each line must contain a positive debit or credit, never both; totals must balance.',
      items: journalLineRequestSchema,
    },
  },
};

const listJournalEntriesQuerySchema = [
  { name: 'page', schema: page, description: 'Page number, starting at 1.' },
  { name: 'pageSize', schema: pageSize, description: 'Maximum number of journal entries; at most 100.' },
  { name: 'from', schema: date, description: 'Filter by transaction date, inclusive.' },
  { name: 'to', schema: date, description: 'Filter by transaction date, inclusive.' },
  { name: 'currency', schema: currency, description: 'Filter by three-letter currency code.' },
];

const createPaymentRequestSchema = {
  type: 'object',
  required: [
    'direction',
    'paidOn',
    'currency',
    'amount',
    'description',
    'cashAccountId',
    'counterAccountId',
    'idempotencyKey',
  ],
  properties: {
    direction: paymentDirection,
    paidOn: date,
    currency,
    amount: { ...money, description: 'Positive amount with at most two decimal places.' },
    description: { type: 'string', minLength: 1, maxLength: 2000 },
    reference: { type: 'string', maxLength: 120 },
    cashAccountId: uuid,
    counterAccountId: uuid,
    budgetId: uuid,
    idempotencyKey: { type: 'string', minLength: 1, maxLength: 100 },
  },
};

const listPaymentsQuerySchema = [
  { name: 'page', schema: page, description: 'Page number, starting at 1.' },
  { name: 'pageSize', schema: pageSize, description: 'Maximum number of payments; at most 100.' },
  { name: 'direction', schema: paymentDirection, description: 'Filter by payment direction.' },
  { name: 'from', schema: date, description: 'Filter by payment date, inclusive.' },
  { name: 'to', schema: date, description: 'Filter by payment date, inclusive.' },
];

const reversePaymentRequestSchema = {
  type: 'object',
  required: ['reversalDate', 'reason', 'idempotencyKey'],
  properties: {
    reversalDate: date,
    reason: { type: 'string', minLength: 1, maxLength: 500 },
    idempotencyKey: { type: 'string', minLength: 1, maxLength: 64 },
  },
};

const accountResponseSchema = {
  type: 'object',
  required: [
    'id',
    'tenant_id',
    'code',
    'name',
    'accountType',
    'isActive',
    'createdBy',
    'createdAt',
  ],
  properties: {
    id: uuid,
    tenant_id: uuid,
    code: { type: 'string' },
    name: { type: 'string' },
    accountType,
    isActive: { type: 'boolean' },
    createdBy: { ...uuid, nullable: true },
    createdAt: dateTime,
  },
};

const accountListItemResponseSchema = {
  type: 'object',
  required: ['id', 'code', 'name', 'accountType', 'isActive', 'createdAt'],
  properties: {
    id: uuid,
    code: { type: 'string' },
    name: { type: 'string' },
    accountType,
    isActive: { type: 'boolean' },
    createdAt: dateTime,
  },
};

const budgetResponseSchema = {
  type: 'object',
  required: [
    'id',
    'tenant_id',
    'code',
    'name',
    'accountId',
    'periodStart',
    'periodEnd',
    'amount',
    'createdBy',
    'createdAt',
  ],
  properties: {
    id: uuid,
    tenant_id: uuid,
    code: { type: 'string' },
    name: { type: 'string' },
    accountId: uuid,
    periodStart: date,
    periodEnd: date,
    amount: money,
    createdBy: { ...uuid, nullable: true },
    createdAt: dateTime,
  },
};

const budgetListItemResponseSchema = {
  type: 'object',
  required: [
    'id',
    'code',
    'name',
    'accountId',
    'periodStart',
    'periodEnd',
    'amount',
    'actualAmount',
    'availableAmount',
  ],
  properties: {
    id: uuid,
    code: { type: 'string' },
    name: { type: 'string' },
    accountId: uuid,
    periodStart: date,
    periodEnd: date,
    amount: money,
    actualAmount: signedMoney,
    availableAmount: signedMoney,
  },
};

const journalLineResponseSchema = {
  type: 'object',
  required: [
    'id',
    'lineNumber',
    'accountId',
    'budgetId',
    'accountCode',
    'accountName',
    'debit',
    'credit',
    'description',
  ],
  properties: {
    id: uuid,
    lineNumber: { type: 'integer', minimum: 1 },
    accountId: uuid,
    budgetId: { ...uuid, nullable: true },
    accountCode: { type: 'string' },
    accountName: { type: 'string' },
    debit: money,
    credit: money,
    description: { type: 'string' },
  },
};

const journalEntryResponseSchema = {
  type: 'object',
  required: [
    'id',
    'tenant_id',
    'transactionDate',
    'currency',
    'description',
    'idempotencyKey',
    'status',
    'createdBy',
    'createdAt',
    'postedAt',
    'lines',
  ],
  properties: {
    id: uuid,
    tenant_id: uuid,
    transactionDate: date,
    currency,
    description: { type: 'string' },
    idempotencyKey,
    status: journalStatus,
    createdBy: { ...uuid, nullable: true },
    createdAt: dateTime,
    postedAt: dateTime,
    lines: { type: 'array', items: journalLineResponseSchema },
  },
};

const journalEntryListItemResponseSchema = {
  type: 'object',
  required: [
    'id',
    'transactionDate',
    'currency',
    'description',
    'status',
    'createdBy',
    'createdAt',
    'postedAt',
    'lines',
  ],
  properties: {
    id: uuid,
    transactionDate: date,
    currency,
    description: { type: 'string' },
    status: journalStatus,
    createdBy: { ...uuid, nullable: true },
    createdAt: dateTime,
    postedAt: dateTime,
    lines: { type: 'array', items: journalLineResponseSchema },
  },
};

const journalEntryReferenceResponseSchema = {
  type: 'object',
  required: [
    'id',
    'tenant_id',
    'transactionDate',
    'currency',
    'description',
    'idempotencyKey',
    'status',
    'createdBy',
    'createdAt',
    'postedAt',
    'lines',
  ],
  properties: {
    ...journalEntryResponseSchema.properties,
  },
};

const paymentResponseSchema = {
  type: 'object',
  required: [
    'id',
    'tenant_id',
    'direction',
    'paidOn',
    'currency',
    'amount',
    'description',
    'reference',
    'cashAccountId',
    'counterAccountId',
    'budgetId',
    'journalEntryId',
    'idempotencyKey',
    'status',
    'reversalEntryId',
    'reversalIdempotencyKey',
    'reversalReason',
    'reversalDate',
    'reversedBy',
    'createdBy',
    'createdAt',
    'journalEntry',
  ],
  properties: {
    id: uuid,
    tenant_id: uuid,
    direction: paymentDirection,
    paidOn: date,
    currency,
    amount: money,
    description: { type: 'string' },
    reference: { type: 'string', nullable: true },
    cashAccountId: uuid,
    counterAccountId: uuid,
    budgetId: { ...uuid, nullable: true },
    journalEntryId: uuid,
    idempotencyKey: { type: 'string', minLength: 1, maxLength: 100 },
    status: paymentStatus,
    reversalEntryId: { ...uuid, nullable: true },
    reversalIdempotencyKey: { type: 'string', nullable: true },
    reversalReason: { type: 'string', nullable: true },
    reversalDate: { ...date, nullable: true },
    reversedBy: { ...uuid, nullable: true },
    createdBy: { ...uuid, nullable: true },
    createdAt: dateTime,
    journalEntry: journalEntryReferenceResponseSchema,
    reversalEntry: journalEntryReferenceResponseSchema,
  },
};

const paymentListItemResponseSchema = {
  type: 'object',
  required: [
    'id',
    'direction',
    'paidOn',
    'currency',
    'amount',
    'description',
    'reference',
    'cashAccountId',
    'counterAccountId',
    'budgetId',
    'journalEntryId',
    'status',
    'reversalEntryId',
    'createdAt',
  ],
  properties: {
    id: uuid,
    direction: paymentDirection,
    paidOn: date,
    currency,
    amount: money,
    description: { type: 'string' },
    reference: { type: 'string', nullable: true },
    cashAccountId: uuid,
    counterAccountId: uuid,
    budgetId: { ...uuid, nullable: true },
    journalEntryId: uuid,
    status: paymentStatus,
    reversalEntryId: { ...uuid, nullable: true },
    createdAt: dateTime,
  },
};

function paginatedResponseSchema(itemSchema) {
  return {
    type: 'object',
    required: ['items', 'page', 'pageSize', 'totalItems', 'totalPages'],
    properties: {
      items: { type: 'array', items: itemSchema },
      page,
      pageSize,
      totalItems: { type: 'integer', minimum: 0 },
      totalPages: { type: 'integer', minimum: 0 },
    },
  };
}

module.exports = {
  createAccountRequestSchema,
  listAccountsQuerySchema,
  createBudgetRequestSchema,
  listBudgetsQuerySchema,
  createJournalEntryRequestSchema,
  listJournalEntriesQuerySchema,
  createPaymentRequestSchema,
  listPaymentsQuerySchema,
  reversePaymentRequestSchema,
  accountResponseSchema,
  accountListItemResponseSchema,
  budgetResponseSchema,
  budgetListItemResponseSchema,
  journalEntryResponseSchema,
  journalEntryListItemResponseSchema,
  paymentResponseSchema,
  paymentListItemResponseSchema,
  paginatedResponseSchema,
};
