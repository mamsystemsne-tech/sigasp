'use strict';

const uuid = { type: 'string', format: 'uuid' };
const timestamp = { type: 'string', format: 'date-time' };
const paginationParameters = [
  { name: 'page', schema: { type: 'integer', minimum: 1, default: 1 }, description: '1-based page number.' },
  { name: 'pageSize', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 }, description: 'Number of records per page.' },
];
const isActiveParameter = {
  schema: { type: 'string', enum: ['true', 'false'] },
  description: 'Filter by active status.',
};

const createWarehouseRequestSchema = {
  type: 'object',
  required: ['code', 'name'],
  properties: {
    code: { type: 'string', minLength: 1, maxLength: 80, pattern: '^[A-Za-z0-9._-]+$', description: 'Trimmed and stored in uppercase.' },
    name: { type: 'string', minLength: 1, maxLength: 180 },
  },
};

const createLocationRequestSchema = {
  type: 'object',
  required: ['warehouseId', 'code', 'name'],
  properties: {
    warehouseId: uuid,
    code: { type: 'string', minLength: 1, maxLength: 80, pattern: '^[A-Za-z0-9._-]+$', description: 'Trimmed and stored in uppercase.' },
    name: { type: 'string', minLength: 1, maxLength: 180 },
  },
};

const createProductRequestSchema = {
  type: 'object',
  required: ['sku', 'name'],
  properties: {
    sku: { type: 'string', minLength: 1, maxLength: 80 },
    name: { type: 'string', minLength: 1, maxLength: 180 },
    description: { type: 'string', default: '' },
    unit: { type: 'string', minLength: 1, maxLength: 40, default: 'unit' },
    lotTrackingEnabled: { type: 'boolean', default: false },
    expiryTrackingEnabled: {
      type: 'boolean',
      default: false,
      description: 'Requires lotTrackingEnabled to also be true.',
    },
  },
};

const expectedVersionParameter = [
  { name: 'expectedVersion', required: true, schema: { type: 'integer', minimum: 1 } },
];
const updateWarehouseRequestSchema = {
  type: 'object', required: ['expectedVersion'], minProperties: 2, additionalProperties: false,
  properties: {
    expectedVersion: { type: 'integer', minimum: 1 },
    name: { type: 'string', minLength: 1, maxLength: 180 },
    isActive: { type: 'boolean' },
  },
};
const updateLocationRequestSchema = { ...updateWarehouseRequestSchema };
const updateProductRequestSchema = {
  type: 'object', required: ['expectedVersion'], minProperties: 2, additionalProperties: false,
  properties: {
    expectedVersion: { type: 'integer', minimum: 1 },
    name: { type: 'string', minLength: 1, maxLength: 180 },
    description: { type: 'string', maxLength: 5000 },
    isActive: { type: 'boolean' },
  },
};

const createMovementRequestSchema = {
  type: 'object',
  required: ['productId', 'operation', 'quantity', 'reason', 'idempotencyKey'],
  properties: {
    productId: uuid,
    locationId: uuid,
    lotId: uuid,
    operation: { type: 'string', enum: ['IN', 'OUT'] },
    quantity: { type: 'integer', minimum: 1 },
    referenceCode: { type: 'string', maxLength: 120, nullable: true, default: null },
    reason: { type: 'string', minLength: 2, maxLength: 2000 },
    idempotencyKey: { type: 'string', minLength: 1, maxLength: 128 },
    metadata: { type: 'object', additionalProperties: true, default: {} },
  },
};

const paginatedResponse = (itemSchema) => ({
  type: 'object',
  required: ['items', 'page', 'pageSize', 'totalItems', 'totalPages'],
  properties: {
    items: { type: 'array', items: itemSchema },
    page: { type: 'integer', minimum: 1 },
    pageSize: { type: 'integer', minimum: 1, maximum: 100 },
    totalItems: { type: 'integer', minimum: 0 },
    totalPages: { type: 'integer', minimum: 0 },
  },
});

const createdWarehouseResponseSchema = {
  type: 'object',
  required: ['id', 'tenant_id', 'code', 'name', 'is_active', 'created_at'],
  properties: {
    id: uuid,
    tenant_id: uuid,
    code: { type: 'string' },
    name: { type: 'string' },
    is_active: { type: 'boolean' },
    created_at: timestamp,
  },
};

const warehouseListItemResponseSchema = {
  type: 'object',
  required: ['id', 'code', 'name', 'is_active', 'created_at'],
  properties: {
    id: uuid,
    code: { type: 'string' },
    name: { type: 'string' },
    is_active: { type: 'boolean' },
    created_at: timestamp,
  },
};
const warehouseMutationResponseSchema = {
  ...warehouseListItemResponseSchema,
  required: [...warehouseListItemResponseSchema.required, 'version', 'updated_at'],
  properties: {
    ...warehouseListItemResponseSchema.properties,
    version: { type: 'integer', minimum: 1 }, updated_at: timestamp,
  },
};

const createdLocationResponseSchema = {
  type: 'object',
  required: ['id', 'tenant_id', 'warehouse_id', 'code', 'name', 'is_active', 'is_virtual', 'created_at'],
  properties: {
    id: uuid,
    tenant_id: uuid,
    warehouse_id: uuid,
    code: { type: 'string' },
    name: { type: 'string' },
    is_active: { type: 'boolean' },
    is_virtual: { type: 'boolean' },
    created_at: timestamp,
  },
};

const locationListItemResponseSchema = {
  type: 'object',
  required: ['id', 'warehouse_id', 'warehouse_code', 'code', 'name', 'is_active', 'is_virtual', 'created_at'],
  properties: {
    id: uuid,
    warehouse_id: uuid,
    warehouse_code: { type: 'string' },
    code: { type: 'string' },
    name: { type: 'string' },
    is_active: { type: 'boolean' },
    is_virtual: { type: 'boolean' },
    created_at: timestamp,
  },
};
const locationMutationResponseSchema = {
  ...locationListItemResponseSchema,
  required: [...locationListItemResponseSchema.required, 'version', 'updated_at'],
  properties: {
    ...locationListItemResponseSchema.properties,
    version: { type: 'integer', minimum: 1 }, updated_at: timestamp,
  },
};

const createdProductResponseSchema = {
  type: 'object',
  required: [
    'id',
    'tenant_id',
    'sku',
    'name',
    'description',
    'unit',
    'lot_tracking_enabled',
    'expiry_tracking_enabled',
    'created_at',
  ],
  properties: {
    id: uuid,
    tenant_id: uuid,
    sku: { type: 'string' },
    name: { type: 'string' },
    description: { type: 'string' },
    unit: { type: 'string' },
    lot_tracking_enabled: { type: 'boolean' },
    expiry_tracking_enabled: { type: 'boolean' },
    created_at: timestamp,
  },
};

const productListItemResponseSchema = {
  type: 'object',
  required: ['id', 'sku', 'name', 'description', 'unit', 'isActive', 'lotTrackingEnabled', 'expiryTrackingEnabled', 'createdAt'],
  properties: {
    id: uuid,
    sku: { type: 'string' },
    name: { type: 'string' },
    description: { type: 'string' },
    unit: { type: 'string' },
    isActive: { type: 'boolean' },
    lotTrackingEnabled: { type: 'boolean' },
    expiryTrackingEnabled: { type: 'boolean' },
    createdAt: timestamp,
  },
};
const productMutationResponseSchema = {
  ...productListItemResponseSchema,
  required: [...productListItemResponseSchema.required, 'version', 'updatedAt'],
  properties: {
    ...productListItemResponseSchema.properties,
    version: { type: 'integer', minimum: 1 }, updatedAt: timestamp,
  },
};

const createdMovementResponseSchema = {
  type: 'object',
  required: [
    'id',
    'tenant_id',
    'product_id',
    'location_id',
    'lot_id',
    'operation',
    'quantity',
    'reference_code',
    'reason',
    'idempotency_key',
    'created_by',
    'metadata',
    'created_at',
  ],
  properties: {
    id: uuid,
    tenant_id: uuid,
    product_id: uuid,
    location_id: { ...uuid, nullable: true },
    lot_id: { ...uuid, nullable: true },
    operation: { type: 'string', enum: ['IN', 'OUT'] },
    quantity: { type: 'integer', minimum: 1 },
    reference_code: { type: 'string', nullable: true },
    reason: { type: 'string' },
    idempotency_key: { type: 'string' },
    created_by: { ...uuid, nullable: true },
    metadata: { type: 'object', additionalProperties: true },
    created_at: timestamp,
  },
};

const movementListItemResponseSchema = {
  type: 'object',
  required: [
    'id',
    'productId',
    'locationId',
    'lotId',
    'productSku',
    'productName',
    'warehouseCode',
    'locationCode',
    'lotNumber',
    'operation',
    'quantity',
    'referenceCode',
    'reason',
    'metadata',
    'createdAt',
  ],
  properties: {
    id: uuid,
    productId: uuid,
    locationId: { ...uuid, nullable: true },
    lotId: { ...uuid, nullable: true },
    productSku: { type: 'string' },
    productName: { type: 'string' },
    warehouseCode: { type: 'string', nullable: true },
    locationCode: { type: 'string', nullable: true },
    lotNumber: { type: 'string', nullable: true },
    operation: { type: 'string', enum: ['IN', 'OUT'] },
    quantity: { type: 'integer', minimum: 1 },
    referenceCode: { type: 'string', nullable: true },
    reason: { type: 'string' },
    metadata: { type: 'object', additionalProperties: true },
    createdAt: timestamp,
  },
};

const balanceResponseSchema = {
  type: 'object',
  required: ['productId', 'locationId', 'balance'],
  properties: {
    productId: uuid,
    locationId: { ...uuid, nullable: true },
    lotId: uuid,
    balance: { type: 'integer', minimum: 0 },
  },
};

module.exports = {
  balanceResponseSchema,
  createLocationRequestSchema,
  createMovementRequestSchema,
  createProductRequestSchema,
  createWarehouseRequestSchema,
  expectedVersionParameter,
  createdLocationResponseSchema,
  createdMovementResponseSchema,
  createdProductResponseSchema,
  createdWarehouseResponseSchema,
  locationListItemResponseSchema,
  locationMutationResponseSchema,
  movementListItemResponseSchema,
  paginatedResponse,
  paginationParameters,
  productListItemResponseSchema,
  productMutationResponseSchema,
  updateLocationRequestSchema,
  updateProductRequestSchema,
  updateWarehouseRequestSchema,
  warehouseMutationResponseSchema,
  warehouseListItemResponseSchema,
  isActiveParameter,
  uuidParameterSchema: uuid,
};
