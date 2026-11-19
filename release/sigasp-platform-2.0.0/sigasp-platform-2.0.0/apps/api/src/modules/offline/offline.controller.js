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
  acknowledgeOutboxSchema,
  listOutboxSchema,
  registerDeviceSchema,
  syncBatchSchema,
  uuidSchema,
} = require('./offline.schemas');
const {
  registerDeviceRequestSchema,
  syncBatchRequestSchema,
  listOutboxQuerySchema,
  acknowledgeOutboxRequestSchema,
  deviceResponseSchema,
  deviceListItemResponseSchema,
  syncBatchResponseSchema,
  outboxListResponseSchema,
  acknowledgeOutboxResponseSchema,
} = require('./offline.openapi');
const { OfflineService } = require('./offline.service');

class OfflineController {
  constructor(offlineService) {
    this.offlineService = offlineService;
  }

  registerDevice(body, request) {
    return this.offlineService.registerDevice(request.user.tenantId, request.user, body);
  }

  listDevices(request) {
    return this.offlineService.listDevices(request.user.tenantId, request.user);
  }

  revokeDevice(deviceId, request) {
    return this.offlineService.revokeDevice(request.user.tenantId, request.user, deviceId);
  }

  processBatch(body, request) {
    return this.offlineService.processBatch(request.user.tenantId, request.user, body);
  }

  listOutbox(query, request) {
    return this.offlineService.listOutbox(request.user.tenantId, request.user, query);
  }

  acknowledgeOutbox(body, request) {
    return this.offlineService.acknowledgeOutbox(
      request.user.tenantId,
      request.user,
      body,
    );
  }
}

const ERROR_DESCRIPTIONS = {
  400: 'The request body, query parameters, or device UUID is invalid.',
  401: 'A valid bearer access token is required.',
  403: 'The user or one of the offline commands lacks the required permission.',
  404: 'The device does not exist in this tenant or is not owned by the user.',
  409: 'The batch, operation, sequence, or device state conflicts with the sync protocol.',
};

function offlineErrorResponses(statuses) {
  return statuses.map((status) => ({
    status,
    description: ERROR_DESCRIPTIONS[status],
    schema: httpErrorResponseSchema,
  }));
}

function describeOfflineRoute(methodName, operation, details = {}) {
  const target = OfflineController.prototype;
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

Inject(OfflineService)(OfflineController, undefined, 0);
Controller('offline')(OfflineController);
ApiTags('Offline')(OfflineController);
ApiBearerAuth()(OfflineController);

Post('devices')(OfflineController.prototype, 'registerDevice', Object.getOwnPropertyDescriptor(OfflineController.prototype, 'registerDevice'));
Body(new ZodValidationPipe(registerDeviceSchema))(OfflineController.prototype, 'registerDevice', 0);
Req()(OfflineController.prototype, 'registerDevice', 1);
RequirePermissions('offline:devices:manage')(OfflineController.prototype, 'registerDevice', Object.getOwnPropertyDescriptor(OfflineController.prototype, 'registerDevice'));
describeOfflineRoute('registerDevice', {
  summary: 'Register an offline device',
  description: 'Registers a tenant-scoped device for the authenticated user; an identical retry returns the existing registration.',
}, {
  body: { description: 'Client-generated device ID and client information.', schema: registerDeviceRequestSchema },
  responses: [
    { status: 201, description: 'The registered device and its synchronization sequence state.', schema: deviceResponseSchema },
    ...offlineErrorResponses([400, 401, 403, 409]),
  ],
});

Get('devices')(OfflineController.prototype, 'listDevices', Object.getOwnPropertyDescriptor(OfflineController.prototype, 'listDevices'));
Req()(OfflineController.prototype, 'listDevices', 0);
RequirePermissions('offline:sync')(OfflineController.prototype, 'listDevices', Object.getOwnPropertyDescriptor(OfflineController.prototype, 'listDevices'));
describeOfflineRoute('listDevices', {
  summary: 'List offline devices',
  description: 'Lists devices visible to the authenticated user; organization administrators can see all tenant devices.',
}, {
  responses: [
    { status: 200, description: 'The visible devices in this tenant.', schema: { type: 'array', items: deviceListItemResponseSchema } },
    ...offlineErrorResponses([401, 403]),
  ],
});

Post('devices/:id/revoke')(OfflineController.prototype, 'revokeDevice', Object.getOwnPropertyDescriptor(OfflineController.prototype, 'revokeDevice'));
Param('id', new ZodValidationPipe(uuidSchema))(OfflineController.prototype, 'revokeDevice', 0);
Req()(OfflineController.prototype, 'revokeDevice', 1);
RequirePermissions('offline:devices:manage')(OfflineController.prototype, 'revokeDevice', Object.getOwnPropertyDescriptor(OfflineController.prototype, 'revokeDevice'));
describeOfflineRoute('revokeDevice', {
  summary: 'Revoke an offline device',
  description: 'Irreversibly revokes a registered device; repeating the request returns its tombstone.',
}, {
  parameters: [{
    name: 'id',
    required: true,
    description: 'Offline device UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  responses: [
    { status: 201, description: 'The revoked device.', schema: deviceResponseSchema },
    ...offlineErrorResponses([400, 401, 403, 404]),
  ],
});

Post('sync')(OfflineController.prototype, 'processBatch', Object.getOwnPropertyDescriptor(OfflineController.prototype, 'processBatch'));
Body(new ZodValidationPipe(syncBatchSchema))(OfflineController.prototype, 'processBatch', 0);
Req()(OfflineController.prototype, 'processBatch', 1);
RequirePermissions('offline:sync')(OfflineController.prototype, 'processBatch', Object.getOwnPropertyDescriptor(OfflineController.prototype, 'processBatch'));
describeOfflineRoute('processBatch', {
  summary: 'Synchronize a batch of offline commands',
  description: 'Processes up to 100 ordered commands with stable IDs; each command requires its own domain permission and may be pending, applied, rejected, or conflicted.',
}, {
  body: { description: 'Batch ID, device ID, client version, and ordered commands.', schema: syncBatchRequestSchema },
  responses: [
    { status: 201, description: 'The batch processing status and per-operation outcomes.', schema: syncBatchResponseSchema },
    ...offlineErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Get('outbox')(OfflineController.prototype, 'listOutbox', Object.getOwnPropertyDescriptor(OfflineController.prototype, 'listOutbox'));
Query(new ZodValidationPipe(listOutboxSchema))(OfflineController.prototype, 'listOutbox', 0);
Req()(OfflineController.prototype, 'listOutbox', 1);
RequirePermissions('offline:sync')(OfflineController.prototype, 'listOutbox', Object.getOwnPropertyDescriptor(OfflineController.prototype, 'listOutbox'));
describeOfflineRoute('listOutbox', {
  summary: 'List unacknowledged offline events',
  description: 'Returns unacknowledged events for a device owned by the authenticated user, after the supplied event ID.',
}, {
  queries: listOutboxQuerySchema,
  responses: [
    { status: 200, description: 'Unacknowledged events and the requested page size.', schema: outboxListResponseSchema },
    ...offlineErrorResponses([400, 401, 403, 404]),
  ],
});

Post('outbox/ack')(OfflineController.prototype, 'acknowledgeOutbox', Object.getOwnPropertyDescriptor(OfflineController.prototype, 'acknowledgeOutbox'));
Body(new ZodValidationPipe(acknowledgeOutboxSchema))(OfflineController.prototype, 'acknowledgeOutbox', 0);
Req()(OfflineController.prototype, 'acknowledgeOutbox', 1);
RequirePermissions('offline:sync')(OfflineController.prototype, 'acknowledgeOutbox', Object.getOwnPropertyDescriptor(OfflineController.prototype, 'acknowledgeOutbox'));
describeOfflineRoute('acknowledgeOutbox', {
  summary: 'Acknowledge offline outbox events',
  description: 'Acknowledges pending events for a device through the specified outbox event ID.',
}, {
  body: { description: 'Device UUID and the highest event ID to acknowledge.', schema: acknowledgeOutboxRequestSchema },
  responses: [
    { status: 201, description: 'The number of acknowledged events.', schema: acknowledgeOutboxResponseSchema },
    ...offlineErrorResponses([400, 401, 403, 404]),
  ],
});

module.exports = { OfflineController };
