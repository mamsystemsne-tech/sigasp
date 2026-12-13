'use strict';

const {
  Body,
  Controller,
  Get,
  Inject,
  Delete,
  Patch,
  Param,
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
  balanceQuerySchema,
  createLocationSchema,
  createProductSchema,
  createStockEntrySchema,
  createWarehouseSchema,
  expectedVersionSchema,
  listLocationsSchema,
  listProductsSchema,
  listStockEntriesSchema,
  listWarehousesSchema,
  uuidSchema,
  updateLocationSchema,
  updateProductSchema,
  updateWarehouseSchema,
} = require('./stock.schemas');
const {
  balanceResponseSchema,
  createLocationRequestSchema,
  createMovementRequestSchema,
  createProductRequestSchema,
  createWarehouseRequestSchema,
  expectedVersionParameter,
  locationMutationResponseSchema,
  productMutationResponseSchema,
  updateLocationRequestSchema,
  updateProductRequestSchema,
  updateWarehouseRequestSchema,
  warehouseMutationResponseSchema,
  createdLocationResponseSchema,
  createdMovementResponseSchema,
  createdProductResponseSchema,
  createdWarehouseResponseSchema,
  locationListItemResponseSchema,
  movementListItemResponseSchema,
  paginatedResponse,
  paginationParameters,
  productListItemResponseSchema,
  warehouseListItemResponseSchema,
  isActiveParameter,
  uuidParameterSchema,
} = require('./stock.openapi');
const { StockService } = require('./stock.service');

class StockController {
  constructor(stockService) {
    this.stockService = stockService;
  }

  createProduct(body, request) {
    return this.stockService.createProduct(request.user.tenantId, request.user.id, body);
  }

  updateProduct(productId, body, request) {
    return this.stockService.updateProduct(request.user.tenantId, request.user.id, productId, body);
  }

  deactivateProduct(productId, query, request) {
    return this.stockService.deactivateProduct(request.user.tenantId, request.user.id, productId, query);
  }

  createWarehouse(body, request) {
    return this.stockService.createWarehouse(request.user.tenantId, request.user.id, body);
  }

  updateWarehouse(warehouseId, body, request) {
    return this.stockService.updateWarehouse(request.user.tenantId, request.user.id, warehouseId, body);
  }

  deactivateWarehouse(warehouseId, query, request) {
    return this.stockService.deactivateWarehouse(request.user.tenantId, request.user.id, warehouseId, query);
  }

  listWarehouses(query, request) {
    return this.stockService.listWarehouses(request.user.tenantId, query);
  }

  createLocation(body, request) {
    return this.stockService.createLocation(request.user.tenantId, request.user.id, body);
  }

  updateLocation(locationId, body, request) {
    return this.stockService.updateLocation(request.user.tenantId, request.user.id, locationId, body);
  }

  deactivateLocation(locationId, query, request) {
    return this.stockService.deactivateLocation(request.user.tenantId, request.user.id, locationId, query);
  }

  listLocations(query, request) {
    return this.stockService.listLocations(request.user.tenantId, query);
  }

  listProducts(query, request) {
    return this.stockService.listProducts(request.user.tenantId, query);
  }

  recordMovement(body, request) {
    return this.stockService.recordMovement(request.user.tenantId, request.user.id, body);
  }

  listMovements(query, request) {
    return this.stockService.listMovements(request.user.tenantId, query);
  }

  async getBalance(productId, query, request) {
    const balance = await this.stockService.getCurrentStock(
      request.user.tenantId,
      productId,
      query.locationId,
      query.lotId,
    );
    return {
      productId,
      locationId: query.locationId || null,
      ...(query.lotId ? { lotId: query.lotId } : {}),
      balance,
    };
  }
}

const STOCK_ERROR_DESCRIPTIONS = {
  400: 'The request body, query parameters, or UUID is invalid.',
  401: 'A valid bearer access token is required.',
  403: 'The user lacks the required Stock permission.',
  404: 'The requested product, warehouse, location, or lot does not exist.',
  409: 'The request conflicts with an existing resource or a stock invariant.',
};

function stockErrorResponses(statuses) {
  return statuses.map((status) => ({
    status,
    description: STOCK_ERROR_DESCRIPTIONS[status],
    schema: httpErrorResponseSchema,
  }));
}

function describeStockRoute(methodName, operation, details = {}) {
  const target = StockController.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(target, methodName);
  ApiOperation(operation)(target, methodName, descriptor);
  if (details.body) ApiBody(details.body)(target, methodName, descriptor);
  for (const parameter of details.parameters || []) {
    ApiParam(parameter)(target, methodName, descriptor);
  }
  for (const query of details.queries || []) {
    ApiQuery({
      name: query.name,
      required: query.required === true,
      description: query.description,
      schema: query.schema,
    })(target, methodName, descriptor);
  }
  for (const response of details.responses || []) {
    ApiResponse(response)(target, methodName, descriptor);
  }
}

Inject(StockService)(StockController, undefined, 0);
Controller('stock')(StockController);
ApiTags('Stock')(StockController);
ApiBearerAuth()(StockController);

Post('warehouses')(StockController.prototype, 'createWarehouse', Object.getOwnPropertyDescriptor(StockController.prototype, 'createWarehouse'));
Body(new ZodValidationPipe(createWarehouseSchema))(StockController.prototype, 'createWarehouse', 0);
Req()(StockController.prototype, 'createWarehouse', 1);
RequirePermissions('stock:create')(StockController.prototype, 'createWarehouse', Object.getOwnPropertyDescriptor(StockController.prototype, 'createWarehouse'));
describeStockRoute('createWarehouse', {
  summary: 'Create a warehouse',
  description: 'Creates a tenant-scoped warehouse; its code is trimmed and normalized to uppercase.',
}, {
  body: { description: 'Warehouse code and display name.', schema: createWarehouseRequestSchema },
  responses: [
    { status: 201, description: 'The created warehouse.', schema: createdWarehouseResponseSchema },
    ...stockErrorResponses([400, 401, 403, 409]),
  ],
});

Get('warehouses')(StockController.prototype, 'listWarehouses', Object.getOwnPropertyDescriptor(StockController.prototype, 'listWarehouses'));
Query(new ZodValidationPipe(listWarehousesSchema))(StockController.prototype, 'listWarehouses', 0);
Req()(StockController.prototype, 'listWarehouses', 1);
RequirePermissions('stock:read')(StockController.prototype, 'listWarehouses', Object.getOwnPropertyDescriptor(StockController.prototype, 'listWarehouses'));
describeStockRoute('listWarehouses', {
  summary: 'List warehouses',
  description: 'Returns a stable, paginated list of tenant warehouses.',
}, {
  queries: [
    ...paginationParameters,
    { name: 'isActive', ...isActiveParameter },
  ],
  responses: [
    { status: 200, description: 'The requested warehouse page.', schema: paginatedResponse(warehouseListItemResponseSchema) },
    ...stockErrorResponses([400, 401, 403]),
  ],
});

Patch('warehouses/:warehouseId')(StockController.prototype, 'updateWarehouse', Object.getOwnPropertyDescriptor(StockController.prototype, 'updateWarehouse'));
Param('warehouseId', new ZodValidationPipe(uuidSchema))(StockController.prototype, 'updateWarehouse', 0);
Body(new ZodValidationPipe(updateWarehouseSchema))(StockController.prototype, 'updateWarehouse', 1);
Req()(StockController.prototype, 'updateWarehouse', 2);
RequirePermissions('stock:warehouses:update')(StockController.prototype, 'updateWarehouse', Object.getOwnPropertyDescriptor(StockController.prototype, 'updateWarehouse'));
describeStockRoute('updateWarehouse', {
  summary: 'Update warehouse details',
  description: 'Updates the name or active state using optimistic versioning. Codes are immutable; warehouses with active locations cannot be deactivated.',
}, {
  parameters: [{ name: 'warehouseId', required: true, schema: uuidParameterSchema }],
  body: { schema: updateWarehouseRequestSchema },
  responses: [
    { status: 200, description: 'Updated warehouse.', schema: warehouseMutationResponseSchema },
    ...stockErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Delete('warehouses/:warehouseId')(StockController.prototype, 'deactivateWarehouse', Object.getOwnPropertyDescriptor(StockController.prototype, 'deactivateWarehouse'));
Param('warehouseId', new ZodValidationPipe(uuidSchema))(StockController.prototype, 'deactivateWarehouse', 0);
Query(new ZodValidationPipe(expectedVersionSchema))(StockController.prototype, 'deactivateWarehouse', 1);
Req()(StockController.prototype, 'deactivateWarehouse', 2);
RequirePermissions('stock:warehouses:update')(StockController.prototype, 'deactivateWarehouse', Object.getOwnPropertyDescriptor(StockController.prototype, 'deactivateWarehouse'));
describeStockRoute('deactivateWarehouse', {
  summary: 'Deactivate a warehouse',
  description: 'Soft-deactivates a warehouse; physical deletion and code reuse are not supported.',
}, {
  parameters: [{ name: 'warehouseId', required: true, schema: uuidParameterSchema }],
  queries: expectedVersionParameter,
  responses: [
    { status: 200, description: 'Inactive warehouse; repeated deactivation is idempotent.', schema: warehouseMutationResponseSchema },
    ...stockErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Post('locations')(StockController.prototype, 'createLocation', Object.getOwnPropertyDescriptor(StockController.prototype, 'createLocation'));
Body(new ZodValidationPipe(createLocationSchema))(StockController.prototype, 'createLocation', 0);
Req()(StockController.prototype, 'createLocation', 1);
RequirePermissions('stock:create')(StockController.prototype, 'createLocation', Object.getOwnPropertyDescriptor(StockController.prototype, 'createLocation'));
describeStockRoute('createLocation', {
  summary: 'Create a warehouse location',
  description: 'Creates a tenant-scoped location in an active warehouse; its code is trimmed and normalized to uppercase.',
}, {
  body: { description: 'Warehouse, location code, and display name.', schema: createLocationRequestSchema },
  responses: [
    { status: 201, description: 'The created location.', schema: createdLocationResponseSchema },
    ...stockErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Get('locations')(StockController.prototype, 'listLocations', Object.getOwnPropertyDescriptor(StockController.prototype, 'listLocations'));
Query(new ZodValidationPipe(listLocationsSchema))(StockController.prototype, 'listLocations', 0);
Req()(StockController.prototype, 'listLocations', 1);
RequirePermissions('stock:read')(StockController.prototype, 'listLocations', Object.getOwnPropertyDescriptor(StockController.prototype, 'listLocations'));
describeStockRoute('listLocations', {
  summary: 'List warehouse locations',
  description: 'Returns a stable, paginated list of tenant locations with their warehouse codes.',
}, {
  queries: [
    ...paginationParameters,
    { name: 'warehouseId', schema: uuidParameterSchema, description: 'Filter by warehouse UUID.' },
    { name: 'isActive', ...isActiveParameter },
  ],
  responses: [
    { status: 200, description: 'The requested location page.', schema: paginatedResponse(locationListItemResponseSchema) },
    ...stockErrorResponses([400, 401, 403]),
  ],
});

Patch('locations/:locationId')(StockController.prototype, 'updateLocation', Object.getOwnPropertyDescriptor(StockController.prototype, 'updateLocation'));
Param('locationId', new ZodValidationPipe(uuidSchema))(StockController.prototype, 'updateLocation', 0);
Body(new ZodValidationPipe(updateLocationSchema))(StockController.prototype, 'updateLocation', 1);
Req()(StockController.prototype, 'updateLocation', 2);
RequirePermissions('stock:locations:update')(StockController.prototype, 'updateLocation', Object.getOwnPropertyDescriptor(StockController.prototype, 'updateLocation'));
describeStockRoute('updateLocation', {
  summary: 'Update warehouse location details',
  description: 'Updates the name or active state using optimistic versioning. Codes and warehouse ownership are immutable; locations with positive stock cannot be deactivated.',
}, {
  parameters: [{ name: 'locationId', required: true, schema: uuidParameterSchema }],
  body: { schema: updateLocationRequestSchema },
  responses: [
    { status: 200, description: 'Updated location.', schema: locationMutationResponseSchema },
    ...stockErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Delete('locations/:locationId')(StockController.prototype, 'deactivateLocation', Object.getOwnPropertyDescriptor(StockController.prototype, 'deactivateLocation'));
Param('locationId', new ZodValidationPipe(uuidSchema))(StockController.prototype, 'deactivateLocation', 0);
Query(new ZodValidationPipe(expectedVersionSchema))(StockController.prototype, 'deactivateLocation', 1);
Req()(StockController.prototype, 'deactivateLocation', 2);
RequirePermissions('stock:locations:update')(StockController.prototype, 'deactivateLocation', Object.getOwnPropertyDescriptor(StockController.prototype, 'deactivateLocation'));
describeStockRoute('deactivateLocation', {
  summary: 'Deactivate a warehouse location',
  description: 'Soft-deactivates an empty location. Existing movement rows remain in the ledger.',
}, {
  parameters: [{ name: 'locationId', required: true, schema: uuidParameterSchema }],
  queries: expectedVersionParameter,
  responses: [
    { status: 200, description: 'Inactive location; repeated deactivation is idempotent.', schema: locationMutationResponseSchema },
    ...stockErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Post('products')(StockController.prototype, 'createProduct', Object.getOwnPropertyDescriptor(StockController.prototype, 'createProduct'));
Body(new ZodValidationPipe(createProductSchema))(StockController.prototype, 'createProduct', 0);
Req()(StockController.prototype, 'createProduct', 1);
RequirePermissions('stock:create')(StockController.prototype, 'createProduct', Object.getOwnPropertyDescriptor(StockController.prototype, 'createProduct'));
describeStockRoute('createProduct', {
  summary: 'Create a product',
  description: 'Creates a tenant-scoped product; expiry tracking requires lot tracking.',
}, {
  body: { description: 'Product identity, unit, and optional tracking flags.', schema: createProductRequestSchema },
  responses: [
    { status: 201, description: 'The created product. Command fields use database snake_case.', schema: createdProductResponseSchema },
    ...stockErrorResponses([400, 401, 403, 409]),
  ],
});

Get('products')(StockController.prototype, 'listProducts', Object.getOwnPropertyDescriptor(StockController.prototype, 'listProducts'));
Query(new ZodValidationPipe(listProductsSchema))(StockController.prototype, 'listProducts', 0);
Req()(StockController.prototype, 'listProducts', 1);
RequirePermissions('stock:read')(StockController.prototype, 'listProducts', Object.getOwnPropertyDescriptor(StockController.prototype, 'listProducts'));
describeStockRoute('listProducts', {
  summary: 'List products',
  description: 'Returns a stable, paginated list of tenant products with optional SKU/name search and active-state filtering.',
}, {
  queries: [
    ...paginationParameters,
    { name: 'search', schema: { type: 'string', minLength: 1, maxLength: 100 }, description: 'Case-insensitive search in SKU and name.' },
    { name: 'isActive', ...isActiveParameter },
  ],
  responses: [
    { status: 200, description: 'The requested product page.', schema: paginatedResponse(productListItemResponseSchema) },
    ...stockErrorResponses([400, 401, 403]),
  ],
});

Patch('products/:productId')(StockController.prototype, 'updateProduct', Object.getOwnPropertyDescriptor(StockController.prototype, 'updateProduct'));
Param('productId', new ZodValidationPipe(uuidSchema))(StockController.prototype, 'updateProduct', 0);
Body(new ZodValidationPipe(updateProductSchema))(StockController.prototype, 'updateProduct', 1);
Req()(StockController.prototype, 'updateProduct', 2);
RequirePermissions('stock:products:update')(StockController.prototype, 'updateProduct', Object.getOwnPropertyDescriptor(StockController.prototype, 'updateProduct'));
describeStockRoute('updateProduct', {
  summary: 'Update product details',
  description: 'Updates name, description, or active state using optimistic versioning. SKU, unit, and lot/expiry tracking rules are immutable.',
}, {
  parameters: [{ name: 'productId', required: true, schema: uuidParameterSchema }],
  body: { schema: updateProductRequestSchema },
  responses: [
    { status: 200, description: 'Updated product.', schema: productMutationResponseSchema },
    ...stockErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Delete('products/:productId')(StockController.prototype, 'deactivateProduct', Object.getOwnPropertyDescriptor(StockController.prototype, 'deactivateProduct'));
Param('productId', new ZodValidationPipe(uuidSchema))(StockController.prototype, 'deactivateProduct', 0);
Query(new ZodValidationPipe(expectedVersionSchema))(StockController.prototype, 'deactivateProduct', 1);
Req()(StockController.prototype, 'deactivateProduct', 2);
RequirePermissions('stock:products:update')(StockController.prototype, 'deactivateProduct', Object.getOwnPropertyDescriptor(StockController.prototype, 'deactivateProduct'));
describeStockRoute('deactivateProduct', {
  summary: 'Deactivate a product',
  description: 'Soft-deactivates a product with no positive balance. Its SKU and append-only movement history remain reserved.',
}, {
  parameters: [{ name: 'productId', required: true, schema: uuidParameterSchema }],
  queries: expectedVersionParameter,
  responses: [
    { status: 200, description: 'Inactive product; repeated deactivation is idempotent.', schema: productMutationResponseSchema },
    ...stockErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Post('movements')(StockController.prototype, 'recordMovement', Object.getOwnPropertyDescriptor(StockController.prototype, 'recordMovement'));
Body(new ZodValidationPipe(createStockEntrySchema))(StockController.prototype, 'recordMovement', 0);
Req()(StockController.prototype, 'recordMovement', 1);
RequirePermissions('stock:create')(StockController.prototype, 'recordMovement', Object.getOwnPropertyDescriptor(StockController.prototype, 'recordMovement'));
describeStockRoute('recordMovement', {
  summary: 'Record a stock movement',
  description: 'Records an idempotent append-only IN or OUT movement. An omitted location uses the virtual UNALLOCATED location; OUT movements cannot make stock negative.',
}, {
  body: { description: 'Product, quantity, optional location/lot, reason, and idempotency key.', schema: createMovementRequestSchema },
  responses: [
    { status: 201, description: 'The recorded movement. Command fields use database snake_case.', schema: createdMovementResponseSchema },
    ...stockErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Get('movements')(StockController.prototype, 'listMovements', Object.getOwnPropertyDescriptor(StockController.prototype, 'listMovements'));
Query(new ZodValidationPipe(listStockEntriesSchema))(StockController.prototype, 'listMovements', 0);
Req()(StockController.prototype, 'listMovements', 1);
RequirePermissions('stock:read')(StockController.prototype, 'listMovements', Object.getOwnPropertyDescriptor(StockController.prototype, 'listMovements'));
describeStockRoute('listMovements', {
  summary: 'List stock movements',
  description: 'Returns a stable, paginated movement ledger with optional product, location, lot, operation, and inclusive ISO-8601 date filters; from must not be after to.',
}, {
  queries: [
    ...paginationParameters,
    { name: 'productId', schema: uuidParameterSchema, description: 'Filter by product UUID.' },
    { name: 'locationId', schema: uuidParameterSchema, description: 'Filter by location UUID.' },
    { name: 'lotId', schema: uuidParameterSchema, description: 'Filter by lot UUID.' },
    { name: 'operation', schema: { type: 'string', enum: ['IN', 'OUT'] }, description: 'Movement direction.' },
    { name: 'from', schema: { type: 'string', format: 'date-time' }, description: 'Inclusive start timestamp; must include a UTC offset.' },
    { name: 'to', schema: { type: 'string', format: 'date-time' }, description: 'Inclusive end timestamp; must include a UTC offset.' },
  ],
  responses: [
    { status: 200, description: 'The requested movement page.', schema: paginatedResponse(movementListItemResponseSchema) },
    ...stockErrorResponses([400, 401, 403, 404]),
  ],
});

Get('products/:productId/balance')(StockController.prototype, 'getBalance', Object.getOwnPropertyDescriptor(StockController.prototype, 'getBalance'));
Param('productId', new ZodValidationPipe(uuidSchema))(StockController.prototype, 'getBalance', 0);
Query(new ZodValidationPipe(balanceQuerySchema))(StockController.prototype, 'getBalance', 1);
Req()(StockController.prototype, 'getBalance', 2);
RequirePermissions('stock:read')(StockController.prototype, 'getBalance', Object.getOwnPropertyDescriptor(StockController.prototype, 'getBalance'));
describeStockRoute('getBalance', {
  summary: 'Get a product stock balance',
  description: 'Returns the global balance by default, or a location- and/or lot-scoped balance.',
}, {
  parameters: [{
    name: 'productId',
    required: true,
    description: 'Product UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  queries: [
    { name: 'locationId', schema: uuidParameterSchema, description: 'Optional location UUID.' },
    { name: 'lotId', schema: uuidParameterSchema, description: 'Optional lot UUID belonging to the product.' },
  ],
  responses: [
    { status: 200, description: 'The current stock balance.', schema: balanceResponseSchema },
    ...stockErrorResponses([400, 401, 403, 404]),
  ],
});

module.exports = { StockController };
