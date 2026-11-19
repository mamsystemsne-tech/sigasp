'use strict';

const {
  Body,
  Controller,
  Get,
  Inject,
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
  createLotSchema,
  listLotsSchema,
  lotBalanceQuerySchema,
  recallLotSchema,
  uuidSchema,
} = require('./lots.schemas');
const {
  createLotRequestSchema,
  recallLotRequestSchema,
  listLotsQuerySchema,
  lotBalanceQueryParameters,
  lotResponseSchema,
  lotListResponseSchema,
  lotBalanceResponseSchema,
} = require('./lots.openapi');
const { LotsService } = require('./lots.service');

class LotsController {
  constructor(lotsService) {
    this.lotsService = lotsService;
  }

  createLot(body, request) {
    return this.lotsService.createLot(
      request.user.tenantId,
      request.user.id,
      body,
    );
  }

  listLots(query, request) {
    return this.lotsService.listLots(request.user.tenantId, query);
  }

  recallLot(lotId, body, request) {
    return this.lotsService.recallLot(
      request.user.tenantId,
      request.user.id,
      lotId,
      body,
    );
  }

  getLotBalance(lotId, query, request) {
    return this.lotsService.getLotBalance(
      request.user.tenantId,
      lotId,
      query.locationId,
    );
  }
}

const ERROR_DESCRIPTIONS = {
  400: 'The request body, query parameters, or lot UUID is invalid.',
  401: 'A valid bearer access token is required.',
  403: 'The user does not have permission to perform this operation.',
  404: 'The lot, product, or location does not exist in this tenant.',
  409: 'The command conflicts with lot tracking, recall, or idempotency constraints.',
};

function lotsErrorResponses(statuses) {
  return statuses.map((status) => ({
    status,
    description: ERROR_DESCRIPTIONS[status],
    schema: httpErrorResponseSchema,
  }));
}

function describeLotsRoute(methodName, operation, details = {}) {
  const target = LotsController.prototype;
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

Inject(LotsService)(LotsController, undefined, 0);
Controller('lots')(LotsController);
ApiTags('Lots')(LotsController);
ApiBearerAuth()(LotsController);

Post()(LotsController.prototype, 'createLot', Object.getOwnPropertyDescriptor(LotsController.prototype, 'createLot'));
Body(new ZodValidationPipe(createLotSchema))(LotsController.prototype, 'createLot', 0);
Req()(LotsController.prototype, 'createLot', 1);
RequirePermissions('lots:create')(LotsController.prototype, 'createLot', Object.getOwnPropertyDescriptor(LotsController.prototype, 'createLot'));
describeLotsRoute('createLot', {
  summary: 'Create a product lot',
  description: 'Creates an idempotent lot for an active product configured for lot tracking.',
}, {
  body: { description: 'Lot identity and optional manufacture/expiry dates.', schema: createLotRequestSchema },
  responses: [
    { status: 201, description: 'The created lot.', schema: lotResponseSchema },
    ...lotsErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Get()(LotsController.prototype, 'listLots', Object.getOwnPropertyDescriptor(LotsController.prototype, 'listLots'));
Query(new ZodValidationPipe(listLotsSchema))(LotsController.prototype, 'listLots', 0);
Req()(LotsController.prototype, 'listLots', 1);
RequirePermissions('lots:read')(LotsController.prototype, 'listLots', Object.getOwnPropertyDescriptor(LotsController.prototype, 'listLots'));
describeLotsRoute('listLots', {
  summary: 'List product lots',
  description: 'Returns a paginated, tenant-scoped lot list with the current aggregate on-hand balance.',
}, {
  queries: listLotsQuerySchema,
  responses: [
    { status: 200, description: 'Lots and pagination metadata.', schema: lotListResponseSchema },
    ...lotsErrorResponses([400, 401, 403]),
  ],
});

Get(':lotId/balance')(LotsController.prototype, 'getLotBalance', Object.getOwnPropertyDescriptor(LotsController.prototype, 'getLotBalance'));
Param('lotId', new ZodValidationPipe(uuidSchema))(LotsController.prototype, 'getLotBalance', 0);
Query(new ZodValidationPipe(lotBalanceQuerySchema))(LotsController.prototype, 'getLotBalance', 1);
Req()(LotsController.prototype, 'getLotBalance', 2);
RequirePermissions('lots:read')(LotsController.prototype, 'getLotBalance', Object.getOwnPropertyDescriptor(LotsController.prototype, 'getLotBalance'));
describeLotsRoute('getLotBalance', {
  summary: 'Get a lot balance',
  description: 'Returns the lot balance tenant-wide or for one location; virtual locations include legacy unlocated stock.',
}, {
  parameters: [{
    name: 'lotId',
    required: true,
    description: 'Product lot UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  queries: lotBalanceQueryParameters,
  responses: [
    { status: 200, description: 'The lot and optional location balance.', schema: lotBalanceResponseSchema },
    ...lotsErrorResponses([400, 401, 403, 404]),
  ],
});

Post(':lotId/recall')(LotsController.prototype, 'recallLot', Object.getOwnPropertyDescriptor(LotsController.prototype, 'recallLot'));
Param('lotId', new ZodValidationPipe(uuidSchema))(LotsController.prototype, 'recallLot', 0);
Body(new ZodValidationPipe(recallLotSchema))(LotsController.prototype, 'recallLot', 1);
Req()(LotsController.prototype, 'recallLot', 2);
RequirePermissions('lots:recall')(LotsController.prototype, 'recallLot', Object.getOwnPropertyDescriptor(LotsController.prototype, 'recallLot'));
describeLotsRoute('recallLot', {
  summary: 'Recall a product lot',
  description: 'Irreversibly recalls a lot; an identical retry returns the existing recall without duplicating audit.',
}, {
  parameters: [{
    name: 'lotId',
    required: true,
    description: 'Product lot UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  body: { description: 'Recall reason.', schema: recallLotRequestSchema },
  responses: [
    { status: 201, description: 'The recalled lot.', schema: lotResponseSchema },
    ...lotsErrorResponses([400, 401, 403, 404, 409]),
  ],
});

module.exports = { LotsController };
