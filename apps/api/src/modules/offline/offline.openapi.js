'use strict';

const uuid = { type: 'string', format: 'uuid' };
const sequence = { type: 'integer', minimum: 1, maximum: Number.MAX_SAFE_INTEGER };
const pageSize = { type: 'integer', minimum: 1, maximum: 100, default: 50 };
const commandType = {
  type: 'string',
  enum: [
    'stock.movement.record',
    'procurement.request.create',
    'finance.payment.create',
  ],
};

const registerDeviceRequestSchema = {
  type: 'object',
  required: ['deviceId', 'name', 'platform', 'clientVersion'],
  properties: {
    deviceId: uuid,
    name: { type: 'string', minLength: 1, maxLength: 120 },
    platform: { type: 'string', minLength: 1, maxLength: 60 },
    clientVersion: { type: 'string', minLength: 1, maxLength: 50 },
  },
};

const syncBatchRequestSchema = {
  type: 'object',
  required: ['batchId', 'deviceId', 'clientVersion', 'operations'],
  properties: {
    batchId: uuid,
    deviceId: uuid,
    clientVersion: { type: 'string', minLength: 1, maxLength: 50 },
    operations: {
      type: 'array',
      minItems: 1,
      maxItems: 100,
      description: 'Operation IDs and sequences must be unique; sequence numbers must be contiguous and in order.',
      items: {
        type: 'object',
        required: ['operationId', 'sequence', 'commandType', 'payload'],
        properties: {
          operationId: uuid,
          sequence,
          commandType,
          payload: { type: 'object', additionalProperties: true },
        },
      },
    },
  },
};

const listOutboxQuerySchema = [
  { name: 'deviceId', required: true, schema: uuid, description: 'Registered device UUID.' },
  { name: 'after', schema: { type: 'integer', minimum: 0, default: 0 }, description: 'Return unacknowledged event IDs greater than this value.' },
  { name: 'pageSize', schema: pageSize, description: 'Maximum number of events to return; at most 100.' },
];

const acknowledgeOutboxRequestSchema = {
  type: 'object',
  required: ['deviceId', 'through'],
  properties: {
    deviceId: uuid,
    through: { type: 'integer', minimum: 1, maximum: Number.MAX_SAFE_INTEGER },
  },
};

const deviceResponseSchema = {
  type: 'object',
  required: [
    'id',
    'tenantId',
    'userId',
    'name',
    'platform',
    'clientVersion',
    'lastClientSequence',
    'lastReservedSequence',
    'createdBy',
    'createdAt',
    'lastSeenAt',
    'revokedAt',
  ],
  properties: {
    id: uuid,
    tenantId: uuid,
    userId: uuid,
    name: { type: 'string' },
    platform: { type: 'string' },
    clientVersion: { type: 'string' },
    lastClientSequence: { type: 'string', pattern: '^\\d+$' },
    lastReservedSequence: { type: 'string', pattern: '^\\d+$' },
    createdBy: { ...uuid, nullable: true },
    createdAt: { type: 'string', format: 'date-time' },
    lastSeenAt: { type: 'string', format: 'date-time', nullable: true },
    revokedAt: { type: 'string', format: 'date-time', nullable: true },
  },
};

const deviceListItemResponseSchema = {
  type: 'object',
  required: [
    'id',
    'userId',
    'name',
    'platform',
    'clientVersion',
    'lastClientSequence',
    'lastReservedSequence',
    'lastSeenAt',
    'revokedAt',
    'createdAt',
  ],
  properties: {
    id: uuid,
    userId: uuid,
    name: { type: 'string' },
    platform: { type: 'string' },
    clientVersion: { type: 'string' },
    lastClientSequence: { type: 'string', pattern: '^\\d+$' },
    lastReservedSequence: { type: 'string', pattern: '^\\d+$' },
    lastSeenAt: { type: 'string', format: 'date-time', nullable: true },
    revokedAt: { type: 'string', format: 'date-time', nullable: true },
    createdAt: { type: 'string', format: 'date-time' },
  },
};

const operationResultResponseSchema = {
  type: 'object',
  additionalProperties: true,
};

const syncBatchResponseSchema = {
  type: 'object',
  required: ['batchId', 'deviceId', 'status', 'processed', 'results'],
  properties: {
    batchId: uuid,
    deviceId: uuid,
    status: { type: 'string', enum: ['completed', 'processing'] },
    processed: { type: 'integer', minimum: 0 },
    results: {
      type: 'array',
      items: {
        type: 'object',
        required: ['operationId', 'sequence', 'status'],
        properties: {
          operationId: uuid,
          sequence,
          status: { type: 'string', enum: ['pending', 'applied', 'conflict', 'failed'] },
          result: operationResultResponseSchema,
        },
      },
    },
  },
};

const outboxEventResponseSchema = {
  type: 'object',
  required: ['id', 'operationId', 'eventType', 'payload', 'createdAt'],
  properties: {
    id: { type: 'string', pattern: '^\\d+$' },
    operationId: uuid,
    eventType: { type: 'string', enum: ['offline.operation.result'] },
    payload: {
      type: 'object',
      required: ['operationId', 'sequence', 'commandType', 'status', 'result'],
      properties: {
        operationId: uuid,
        sequence,
        commandType,
        status: { type: 'string', enum: ['applied', 'conflict', 'failed'] },
        result: operationResultResponseSchema,
      },
    },
    createdAt: { type: 'string', format: 'date-time' },
  },
};

const outboxListResponseSchema = {
  type: 'object',
  required: ['items', 'pageSize'],
  properties: {
    items: { type: 'array', items: outboxEventResponseSchema },
    pageSize,
  },
};

const acknowledgeOutboxResponseSchema = {
  type: 'object',
  required: ['acknowledged'],
  properties: {
    acknowledged: { type: 'integer', minimum: 0 },
  },
};

module.exports = {
  registerDeviceRequestSchema,
  syncBatchRequestSchema,
  listOutboxQuerySchema,
  acknowledgeOutboxRequestSchema,
  deviceResponseSchema,
  deviceListItemResponseSchema,
  syncBatchResponseSchema,
  outboxListResponseSchema,
  acknowledgeOutboxResponseSchema,
};
