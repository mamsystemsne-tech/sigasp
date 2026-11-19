'use strict';

const uuid = { type: 'string', format: 'uuid' };
const date = { type: 'string', format: 'date' };
const dateTime = { type: 'string', format: 'date-time' };
const idempotencyKey = { type: 'string', minLength: 1, maxLength: 128 };
const page = { type: 'integer', minimum: 1, default: 1 };
const pageSize = { type: 'integer', minimum: 1, maximum: 100, default: 25 };

const createLotRequestSchema = {
  type: 'object',
  required: ['productId', 'lotNumber', 'idempotencyKey'],
  properties: {
    productId: uuid,
    lotNumber: { type: 'string', minLength: 1, maxLength: 100 },
    manufacturedOn: date,
    expiresOn: date,
    idempotencyKey,
  },
};

const recallLotRequestSchema = {
  type: 'object',
  required: ['reason'],
  properties: {
    reason: { type: 'string', minLength: 3, maxLength: 2000 },
  },
};

const listLotsQuerySchema = [
  { name: 'page', schema: page, description: 'Page number, starting at 1.' },
  { name: 'pageSize', schema: pageSize, description: 'Maximum number of lots; at most 100.' },
  { name: 'productId', schema: uuid, description: 'Filter by product UUID.' },
  { name: 'status', schema: { type: 'string', enum: ['active', 'recalled'] }, description: 'Filter by lot status.' },
  { name: 'expiresBefore', schema: date, description: 'Include lots expiring on or before this date.' },
];

const lotBalanceQueryParameters = [
  { name: 'locationId', schema: uuid, description: 'Optional location UUID; omitted returns the tenant-wide lot balance.' },
];

const lotResponseSchema = {
  type: 'object',
  required: [
    'id',
    'tenant_id',
    'product_id',
    'lot_number',
    'manufactured_on',
    'expires_on',
    'status',
    'idempotency_key',
    'recall_reason',
    'recalled_by',
    'recalled_at',
    'created_by',
    'created_at',
  ],
  properties: {
    id: uuid,
    tenant_id: uuid,
    product_id: uuid,
    lot_number: { type: 'string' },
    manufactured_on: { ...date, nullable: true },
    expires_on: { ...date, nullable: true },
    status: { type: 'string', enum: ['active', 'recalled'] },
    idempotency_key: idempotencyKey,
    recall_reason: { type: 'string', nullable: true },
    recalled_by: { ...uuid, nullable: true },
    recalled_at: { ...dateTime, nullable: true },
    created_by: { ...uuid, nullable: true },
    created_at: dateTime,
  },
};

const lotListItemResponseSchema = {
  type: 'object',
  required: [
    'id',
    'productId',
    'productSku',
    'productName',
    'lotNumber',
    'manufacturedOn',
    'expiresOn',
    'status',
    'recallReason',
    'recalledBy',
    'recalledAt',
    'createdBy',
    'createdAt',
    'onHand',
  ],
  properties: {
    id: uuid,
    productId: uuid,
    productSku: { type: 'string' },
    productName: { type: 'string' },
    lotNumber: { type: 'string' },
    manufacturedOn: { ...date, nullable: true },
    expiresOn: { ...date, nullable: true },
    status: { type: 'string', enum: ['active', 'recalled'] },
    recallReason: { type: 'string', nullable: true },
    recalledBy: { ...uuid, nullable: true },
    recalledAt: { ...dateTime, nullable: true },
    createdBy: { ...uuid, nullable: true },
    createdAt: dateTime,
    onHand: { type: 'number' },
  },
};

const lotListResponseSchema = {
  type: 'object',
  required: ['items', 'totalItems', 'page', 'pageSize', 'totalPages'],
  properties: {
    items: { type: 'array', items: lotListItemResponseSchema },
    totalItems: { type: 'integer', minimum: 0 },
    page,
    pageSize,
    totalPages: { type: 'integer', minimum: 0 },
  },
};

const lotBalanceResponseSchema = {
  type: 'object',
  required: ['lotId', 'productId', 'locationId', 'balance'],
  properties: {
    lotId: uuid,
    productId: uuid,
    locationId: { ...uuid, nullable: true },
    balance: { type: 'number' },
  },
};

module.exports = {
  createLotRequestSchema,
  recallLotRequestSchema,
  listLotsQuerySchema,
  lotBalanceQueryParameters,
  lotResponseSchema,
  lotListResponseSchema,
  lotBalanceResponseSchema,
};
