'use strict';

const uuid = { type: 'string', format: 'uuid' };
const timestamp = { type: 'string', format: 'date-time' };
const paginationParameters = [
  { name: 'page', schema: { type: 'integer', minimum: 1, default: 1 }, description: '1-based page number.' },
  { name: 'pageSize', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 }, description: 'Number of transfers per page.' },
];

const createTransferRequestSchema = {
  type: 'object',
  required: [
    'sourceLocationId',
    'destinationLocationId',
    'reason',
    'idempotencyKey',
    'lines',
  ],
  description: 'Source and destination must differ. Each product/lot pair may appear only once.',
  properties: {
    sourceLocationId: uuid,
    destinationLocationId: uuid,
    approvalDefinitionId: uuid,
    reason: { type: 'string', minLength: 2, maxLength: 2000 },
    idempotencyKey: { type: 'string', minLength: 1, maxLength: 128 },
    lines: {
      type: 'array',
      minItems: 1,
      maxItems: 100,
      items: {
        type: 'object',
        required: ['productId', 'quantity'],
        properties: {
          productId: uuid,
          lotId: uuid,
          quantity: { type: 'integer', minimum: 1 },
        },
      },
    },
  },
};

const transferLineResponseSchema = {
  type: 'object',
  required: ['id', 'productId', 'lotId', 'lotNumber', 'quantity', 'createdAt'],
  properties: {
    id: uuid,
    productId: uuid,
    lotId: { ...uuid, nullable: true },
    lotNumber: { type: 'string', nullable: true },
    quantity: { type: 'integer', minimum: 1 },
    createdAt: timestamp,
  },
};

const workflowInstanceResponseSchema = {
  type: 'object',
  required: ['id', 'definitionId', 'state'],
  properties: {
    id: uuid,
    definitionId: uuid,
    state: { type: 'string' },
  },
};

const transferResponseSchema = {
  type: 'object',
  required: [
    'id',
    'warehouseId',
    'destinationWarehouseId',
    'sourceLocationId',
    'destinationLocationId',
    'status',
    'idempotencyKey',
    'reason',
    'createdBy',
    'createdAt',
    'updatedAt',
    'executedAt',
    'cancelledAt',
    'workflowInstances',
    'lines',
  ],
  properties: {
    id: uuid,
    warehouseId: uuid,
    destinationWarehouseId: uuid,
    sourceLocationId: uuid,
    destinationLocationId: uuid,
    status: { type: 'string', enum: ['pending', 'completed', 'cancelled'] },
    idempotencyKey: { type: 'string' },
    reason: { type: 'string' },
    createdBy: { ...uuid, nullable: true },
    createdAt: timestamp,
    updatedAt: timestamp,
    executedAt: { ...timestamp, nullable: true },
    cancelledAt: { ...timestamp, nullable: true },
    workflowInstances: { type: 'array', items: workflowInstanceResponseSchema },
    lines: { type: 'array', minItems: 1, items: transferLineResponseSchema },
  },
};

const transferListItemResponseSchema = {
  type: 'object',
  required: [
    'id',
    'warehouseId',
    'destinationWarehouseId',
    'sourceLocationId',
    'destinationLocationId',
    'status',
    'reason',
    'createdBy',
    'createdAt',
    'updatedAt',
    'executedAt',
    'cancelledAt',
  ],
  properties: {
    id: uuid,
    warehouseId: uuid,
    destinationWarehouseId: uuid,
    sourceLocationId: uuid,
    destinationLocationId: uuid,
    status: { type: 'string', enum: ['pending', 'completed', 'cancelled'] },
    reason: { type: 'string' },
    createdBy: { ...uuid, nullable: true },
    createdAt: timestamp,
    updatedAt: timestamp,
    executedAt: { ...timestamp, nullable: true },
    cancelledAt: { ...timestamp, nullable: true },
  },
};

const transferListResponseSchema = {
  type: 'object',
  required: ['items', 'totalItems', 'page', 'pageSize', 'totalPages'],
  properties: {
    items: { type: 'array', items: transferListItemResponseSchema },
    totalItems: { type: 'integer', minimum: 0 },
    page: { type: 'integer', minimum: 1 },
    pageSize: { type: 'integer', minimum: 1, maximum: 100 },
    totalPages: { type: 'integer', minimum: 0 },
  },
};

module.exports = {
  createTransferRequestSchema,
  paginationParameters,
  transferListResponseSchema,
  transferResponseSchema,
};
