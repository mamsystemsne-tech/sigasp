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
  createTransferSchema,
  listTransfersSchema,
  uuidSchema,
} = require('./transfers.schemas');
const {
  createTransferRequestSchema,
  paginationParameters,
  transferListResponseSchema,
  transferResponseSchema,
} = require('./transfers.openapi');
const { TransfersService } = require('./transfers.service');

class TransfersController {
  constructor(transfersService) {
    this.transfersService = transfersService;
  }

  createTransfer(body, request) {
    return this.transfersService.createTransfer(
      request.user.tenantId,
      request.user.id,
      body,
      request.requestId,
    );
  }

  listTransfers(query, request) {
    return this.transfersService.listTransfers(request.user.tenantId, query);
  }

  getTransfer(transferId, request) {
    return this.transfersService.getTransfer(request.user.tenantId, transferId);
  }

  executeTransfer(transferId, request) {
    return this.transfersService.executeTransfer(
      request.user.tenantId,
      request.user.id,
      transferId,
      request.requestId,
    );
  }

  cancelTransfer(transferId, request) {
    return this.transfersService.cancelTransfer(
      request.user.tenantId,
      request.user.id,
      transferId,
      request.requestId,
    );
  }
}

const TRANSFER_ERROR_DESCRIPTIONS = {
  400: 'The request body, query parameters, or transfer UUID is invalid.',
  401: 'A valid bearer access token is required.',
  403: 'The user lacks the required Transfers permission.',
  404: 'The transfer, location, product, or lot does not exist in this tenant.',
  409: 'The request conflicts with transfer state, approval, stock, or idempotency rules.',
};

function transferErrorResponses(statuses) {
  return statuses.map((status) => ({
    status,
    description: TRANSFER_ERROR_DESCRIPTIONS[status],
    schema: httpErrorResponseSchema,
  }));
}

function describeTransferRoute(methodName, operation, details = {}) {
  const target = TransfersController.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(target, methodName);
  ApiOperation(operation)(target, methodName, descriptor);
  if (details.body) ApiBody(details.body)(target, methodName, descriptor);
  if (details.parameter) ApiParam(details.parameter)(target, methodName, descriptor);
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

Inject(TransfersService)(TransfersController, undefined, 0);
Controller('transfers')(TransfersController);
ApiTags('Transfers')(TransfersController);
ApiBearerAuth()(TransfersController);

Post()(TransfersController.prototype, 'createTransfer', Object.getOwnPropertyDescriptor(TransfersController.prototype, 'createTransfer'));
Body(new ZodValidationPipe(createTransferSchema))(TransfersController.prototype, 'createTransfer', 0);
Req()(TransfersController.prototype, 'createTransfer', 1);
RequirePermissions('transfers:create')(TransfersController.prototype, 'createTransfer', Object.getOwnPropertyDescriptor(TransfersController.prototype, 'createTransfer'));
describeTransferRoute('createTransfer', {
  summary: 'Create a stock transfer',
  description: 'Creates an idempotent pending transfer between two distinct active locations. Execution is an immediate atomic stock movement, not an in-transit shipment.',
}, {
  body: { description: 'Locations, reason, idempotency key, optional approval workflow, and transfer lines.', schema: createTransferRequestSchema },
  responses: [
    { status: 201, description: 'The created transfer, lines, and linked workflow instances.', schema: transferResponseSchema },
    ...transferErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Get()(TransfersController.prototype, 'listTransfers', Object.getOwnPropertyDescriptor(TransfersController.prototype, 'listTransfers'));
Query(new ZodValidationPipe(listTransfersSchema))(TransfersController.prototype, 'listTransfers', 0);
Req()(TransfersController.prototype, 'listTransfers', 1);
RequirePermissions('transfers:read')(TransfersController.prototype, 'listTransfers', Object.getOwnPropertyDescriptor(TransfersController.prototype, 'listTransfers'));
describeTransferRoute('listTransfers', {
  summary: 'List stock transfers',
  description: 'Returns a stable, paginated tenant-scoped list, optionally filtered by transfer status.',
}, {
  queries: [
    ...paginationParameters,
    { name: 'status', schema: { type: 'string', enum: ['pending', 'completed', 'cancelled'] }, description: 'Filter by transfer state.' },
  ],
  responses: [
    { status: 200, description: 'The requested transfer page.', schema: transferListResponseSchema },
    ...transferErrorResponses([400, 401, 403]),
  ],
});

Get(':id')(TransfersController.prototype, 'getTransfer', Object.getOwnPropertyDescriptor(TransfersController.prototype, 'getTransfer'));
Param('id', new ZodValidationPipe(uuidSchema))(TransfersController.prototype, 'getTransfer', 0);
Req()(TransfersController.prototype, 'getTransfer', 1);
RequirePermissions('transfers:read')(TransfersController.prototype, 'getTransfer', Object.getOwnPropertyDescriptor(TransfersController.prototype, 'getTransfer'));
describeTransferRoute('getTransfer', {
  summary: 'Get a stock transfer',
  description: 'Returns transfer details, immutable lines, and any linked approval workflow instances.',
}, {
  parameter: {
    name: 'id',
    required: true,
    description: 'Transfer UUID.',
    schema: { type: 'string', format: 'uuid' },
  },
  responses: [
    { status: 200, description: 'The transfer details.', schema: transferResponseSchema },
    ...transferErrorResponses([400, 401, 403, 404]),
  ],
});

Post(':id/execute')(TransfersController.prototype, 'executeTransfer', Object.getOwnPropertyDescriptor(TransfersController.prototype, 'executeTransfer'));
Param('id', new ZodValidationPipe(uuidSchema))(TransfersController.prototype, 'executeTransfer', 0);
Req()(TransfersController.prototype, 'executeTransfer', 1);
RequirePermissions('transfers:execute')(TransfersController.prototype, 'executeTransfer', Object.getOwnPropertyDescriptor(TransfersController.prototype, 'executeTransfer'));
describeTransferRoute('executeTransfer', {
  summary: 'Execute a stock transfer',
  description: 'Revalidates stock and approvals, then atomically writes outbound and inbound movements. Repeating execution after completion returns the completed transfer.',
}, {
  parameter: {
    name: 'id',
    required: true,
    description: 'Transfer UUID.',
    schema: { type: 'string', format: 'uuid' },
  },
  responses: [
    { status: 201, description: 'The completed transfer.', schema: transferResponseSchema },
    ...transferErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Post(':id/cancel')(TransfersController.prototype, 'cancelTransfer', Object.getOwnPropertyDescriptor(TransfersController.prototype, 'cancelTransfer'));
Param('id', new ZodValidationPipe(uuidSchema))(TransfersController.prototype, 'cancelTransfer', 0);
Req()(TransfersController.prototype, 'cancelTransfer', 1);
RequirePermissions('transfers:cancel')(TransfersController.prototype, 'cancelTransfer', Object.getOwnPropertyDescriptor(TransfersController.prototype, 'cancelTransfer'));
describeTransferRoute('cancelTransfer', {
  summary: 'Cancel a pending stock transfer',
  description: 'Cancels only a pending transfer. A repeated cancellation returns the cancelled transfer without new stock movement.',
}, {
  parameter: {
    name: 'id',
    required: true,
    description: 'Transfer UUID.',
    schema: { type: 'string', format: 'uuid' },
  },
  responses: [
    { status: 201, description: 'The cancelled transfer.', schema: transferResponseSchema },
    ...transferErrorResponses([400, 401, 403, 404, 409]),
  ],
});

module.exports = { TransfersController };
