'use strict';

const {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Req,
} = require('@nestjs/common');
const {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} = require('@nestjs/swagger');
const { RequirePermissions } = require('../../common/auth-metadata');
const { ZodValidationPipe } = require('../../common/zod-validation.pipe');
const {
  createDefinitionSchema,
  createInstanceSchema,
  transitionInstanceSchema,
  assignInstanceSchema,
  delegateInstanceSchema,
  uuidSchema,
} = require('./workflow.schemas');
const {
  workflowDefinitionRequestSchema,
  workflowInstanceRequestSchema,
  workflowTransitionRequestSchema,
  workflowAssignmentRequestSchema,
  workflowDelegationRequestSchema,
  workflowDefinitionResponseSchema,
  workflowDefinitionListResponseSchema,
  workflowInstanceResponseSchema,
  overdueWorkflowAssignmentListResponseSchema,
  workflowAssignmentCandidateListResponseSchema,
} = require('./workflow.openapi');
const { WorkflowService } = require('./workflow.service');

class WorkflowController {
  constructor(workflowService) {
    this.workflowService = workflowService;
  }

  createDefinition(body, request) {
    return this.workflowService.createDefinition(
      request.user.tenantId,
      request.user.id,
      body,
    );
  }

  listDefinitions(request) {
    return this.workflowService.listDefinitions(request.user.tenantId);
  }

  createInstance(body, request) {
    return this.workflowService.createInstance(
      request.user.tenantId,
      request.user.id,
      body,
    );
  }

  getInstance(instanceId, request) {
    return this.workflowService.getInstance(request.user.tenantId, instanceId);
  }

  listAssignmentCandidates(instanceId, request) {
    return this.workflowService.listAssignmentCandidates(request.user.tenantId, instanceId);
  }

  transitionInstance(instanceId, body, request) {
    return this.workflowService.transitionInstance(
      request.user.tenantId,
      request.user.id,
      instanceId,
      body,
    );
  }

  assignInstance(instanceId, body, request) {
    return this.workflowService.assignInstance(
      request.user.tenantId,
      request.user.id,
      instanceId,
      body,
    );
  }

  delegateInstance(instanceId, body, request) {
    return this.workflowService.delegateInstance(
      request.user.tenantId,
      request.user.id,
      instanceId,
      body,
    );
  }

  listOverdue(request) {
    return this.workflowService.listOverdue(request.user.tenantId);
  }
}

function describeWorkflowRoute(methodName, operation, details = {}) {
  const target = WorkflowController.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(target, methodName);
  ApiOperation(operation)(target, methodName, descriptor);
  if (details.body) ApiBody(details.body)(target, methodName, descriptor);
  for (const parameter of details.parameters || []) {
    ApiParam(parameter)(target, methodName, descriptor);
  }
  for (const response of details.responses || []) {
    ApiResponse(response)(target, methodName, descriptor);
  }
}

Inject(WorkflowService)(WorkflowController, undefined, 0);
Controller('workflows')(WorkflowController);
ApiTags('Workflows')(WorkflowController);
ApiBearerAuth()(WorkflowController);

Post('definitions')(WorkflowController.prototype, 'createDefinition', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'createDefinition'));
Body(new ZodValidationPipe(createDefinitionSchema))(WorkflowController.prototype, 'createDefinition', 0);
Req()(WorkflowController.prototype, 'createDefinition', 1);
RequirePermissions('workflow:create')(WorkflowController.prototype, 'createDefinition', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'createDefinition'));
describeWorkflowRoute('createDefinition', {
  summary: 'Create a workflow definition',
  description: 'Creates an immutable tenant-scoped definition and its transition graph.',
}, {
  body: {
    description: 'Definition and initial transition graph.',
    schema: workflowDefinitionRequestSchema,
  },
  responses: [
    {
      status: 201,
      description: 'The created workflow definition.',
      schema: workflowDefinitionResponseSchema,
    },
    { status: 400, description: 'The definition request is invalid.' },
    { status: 401, description: 'A valid bearer access token is required.' },
    { status: 403, description: 'The user does not have workflow:create permission.' },
    { status: 409, description: 'The definition code or a referenced permission conflicts.' },
  ],
});

Get('definitions')(WorkflowController.prototype, 'listDefinitions', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'listDefinitions'));
Req()(WorkflowController.prototype, 'listDefinitions', 0);
RequirePermissions('workflow:read')(WorkflowController.prototype, 'listDefinitions', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'listDefinitions'));
describeWorkflowRoute('listDefinitions', {
  summary: 'List workflow definitions',
  description: 'Returns definitions belonging to the authenticated tenant.',
}, {
  responses: [
    {
      status: 200,
      description: 'Tenant-scoped workflow definitions.',
      schema: workflowDefinitionListResponseSchema,
    },
    { status: 401, description: 'A valid bearer access token is required.' },
    { status: 403, description: 'The user does not have workflow:read permission.' },
  ],
});

Post('instances')(WorkflowController.prototype, 'createInstance', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'createInstance'));
Body(new ZodValidationPipe(createInstanceSchema))(WorkflowController.prototype, 'createInstance', 0);
Req()(WorkflowController.prototype, 'createInstance', 1);
RequirePermissions('workflow:create')(WorkflowController.prototype, 'createInstance', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'createInstance'));
describeWorkflowRoute('createInstance', {
  summary: 'Create a workflow instance',
  description: 'Creates an idempotent instance for a resource supported by direct workflow commands.',
}, {
  body: {
    description: 'Resource identity and idempotency key.',
    schema: workflowInstanceRequestSchema,
  },
  responses: [
    {
      status: 201,
      description: 'The created workflow instance.',
      schema: workflowInstanceResponseSchema,
    },
    { status: 400, description: 'The instance request is invalid.' },
    { status: 401, description: 'A valid bearer access token is required.' },
    { status: 403, description: 'The user cannot create this workflow instance directly.' },
    { status: 404, description: 'The workflow definition does not exist in this tenant.' },
    { status: 409, description: 'The resource already has an instance or the idempotency key conflicts.' },
  ],
});

Get('instances/:id')(WorkflowController.prototype, 'getInstance', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'getInstance'));
Param('id', new ZodValidationPipe(uuidSchema))(WorkflowController.prototype, 'getInstance', 0);
Req()(WorkflowController.prototype, 'getInstance', 1);
RequirePermissions('workflow:read')(WorkflowController.prototype, 'getInstance', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'getInstance'));
describeWorkflowRoute('getInstance', {
  summary: 'Get a workflow instance',
  description: 'Returns the current state, transition history, and assignment history for a tenant-scoped instance.',
}, {
  parameters: [{
    name: 'id',
    required: true,
    description: 'Workflow instance UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  responses: [
    {
      status: 200,
      description: 'The workflow instance and its history.',
      schema: workflowInstanceResponseSchema,
    },
    { status: 400, description: 'The instance id is invalid.' },
    { status: 401, description: 'A valid bearer access token is required.' },
    { status: 403, description: 'The user does not have workflow:read permission.' },
    { status: 404, description: 'The workflow instance does not exist in this tenant.' },
  ],
});

Get('instances/:id/assignment-candidates')(WorkflowController.prototype, 'listAssignmentCandidates', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'listAssignmentCandidates'));
Param('id', new ZodValidationPipe(uuidSchema))(WorkflowController.prototype, 'listAssignmentCandidates', 0);
Req()(WorkflowController.prototype, 'listAssignmentCandidates', 1);
RequirePermissions('workflow:read')(WorkflowController.prototype, 'listAssignmentCandidates', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'listAssignmentCandidates'));
describeWorkflowRoute('listAssignmentCandidates', {
  summary: 'List eligible workflow assignment candidates',
  description: 'Returns at most 200 active users in the authenticated tenant who can perform an outgoing transition from this instance state. Assignment still rechecks eligibility.',
}, {
  parameters: [{ name: 'id', required: true, description: 'Workflow instance UUID.', schema: { type: 'string', format: 'uuid' } }],
  responses: [
    { status: 200, description: 'Eligible tenant users, ordered by display name.', schema: workflowAssignmentCandidateListResponseSchema },
    { status: 400, description: 'The instance id is invalid.' },
    { status: 401, description: 'A valid bearer access token is required.' },
    { status: 403, description: 'The user does not have workflow:read permission.' },
    { status: 404, description: 'The workflow instance does not exist in this tenant.' },
  ],
});

Post('instances/:id/transitions')(WorkflowController.prototype, 'transitionInstance', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'transitionInstance'));
Param('id', new ZodValidationPipe(uuidSchema))(WorkflowController.prototype, 'transitionInstance', 0);
Body(new ZodValidationPipe(transitionInstanceSchema))(WorkflowController.prototype, 'transitionInstance', 1);
Req()(WorkflowController.prototype, 'transitionInstance', 2);
RequirePermissions('workflow:transition')(WorkflowController.prototype, 'transitionInstance', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'transitionInstance'));
describeWorkflowRoute('transitionInstance', {
  summary: 'Apply a workflow transition',
  description: 'Applies an authorized edge from the current state; repeated idempotent requests return the current instance.',
}, {
  parameters: [{
    name: 'id',
    required: true,
    description: 'Workflow instance UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  body: {
    description: 'Target state, reason, idempotency key, and optional metadata.',
    schema: workflowTransitionRequestSchema,
  },
  responses: [
    {
      status: 201,
      description: 'The updated workflow instance and transition history.',
      schema: workflowInstanceResponseSchema,
    },
    { status: 400, description: 'The transition request or instance id is invalid.' },
    { status: 401, description: 'A valid bearer access token is required.' },
    { status: 403, description: 'The user is not authorized to apply this transition.' },
    { status: 404, description: 'The workflow instance does not exist in this tenant.' },
    { status: 409, description: 'The requested transition or idempotency key conflicts.' },
  ],
});

Post('instances/:id/assignments')(WorkflowController.prototype, 'assignInstance', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'assignInstance'));
Param('id', new ZodValidationPipe(uuidSchema))(WorkflowController.prototype, 'assignInstance', 0);
Body(new ZodValidationPipe(assignInstanceSchema))(WorkflowController.prototype, 'assignInstance', 1);
Req()(WorkflowController.prototype, 'assignInstance', 2);
RequirePermissions('workflow:assign')(WorkflowController.prototype, 'assignInstance', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'assignInstance'));
describeWorkflowRoute('assignInstance', {
  summary: 'Assign or reassign a workflow step',
  description: 'Omitting dueAt preserves the current deadline; null clears it. A new assignment without dueAt has no deadline.',
}, {
  parameters: [{
    name: 'id',
    required: true,
    description: 'Workflow instance UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  body: {
    description: 'Assignment command. dueAt is optional and accepts an ISO 8601 date-time with offset or null.',
    schema: workflowAssignmentRequestSchema,
  },
  responses: [
    {
      status: 201,
      description: 'The updated workflow instance and assignment history.',
      schema: workflowInstanceResponseSchema,
    },
    { status: 400, description: 'The assignment request or instance id is invalid.' },
    { status: 401, description: 'A valid bearer access token is required.' },
    { status: 403, description: 'The user is not authorized to assign this step.' },
    { status: 404, description: 'The workflow instance does not exist in this tenant.' },
    { status: 409, description: 'The assignment conflicts with the current state or idempotency key.' },
  ],
});

Post('instances/:id/assignments/delegate')(WorkflowController.prototype, 'delegateInstance', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'delegateInstance'));
Param('id', new ZodValidationPipe(uuidSchema))(WorkflowController.prototype, 'delegateInstance', 0);
Body(new ZodValidationPipe(delegateInstanceSchema))(WorkflowController.prototype, 'delegateInstance', 1);
Req()(WorkflowController.prototype, 'delegateInstance', 2);
RequirePermissions('workflow:delegate')(WorkflowController.prototype, 'delegateInstance', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'delegateInstance'));
describeWorkflowRoute('delegateInstance', {
  summary: 'Delegate the current workflow assignment',
  description: 'Delegation preserves the current deadline; dueAt cannot be supplied or changed.',
}, {
  parameters: [{
    name: 'id',
    required: true,
    description: 'Workflow instance UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  body: {
    description: 'Strict delegation command; unknown fields, including dueAt, are rejected.',
    schema: workflowDelegationRequestSchema,
  },
  responses: [
    {
      status: 201,
      description: 'The updated workflow instance and assignment history.',
      schema: workflowInstanceResponseSchema,
    },
    { status: 400, description: 'The delegation request or instance id is invalid.' },
    { status: 401, description: 'A valid bearer access token is required.' },
    { status: 403, description: 'Only the current assignee or an authorized manager may delegate.' },
    { status: 404, description: 'The workflow instance does not exist in this tenant.' },
    { status: 409, description: 'No current assignment exists or the idempotency key conflicts.' },
  ],
});

Get('overdue')(WorkflowController.prototype, 'listOverdue', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'listOverdue'));
Req()(WorkflowController.prototype, 'listOverdue', 0);
RequirePermissions('workflow:read')(WorkflowController.prototype, 'listOverdue', Object.getOwnPropertyDescriptor(WorkflowController.prototype, 'listOverdue'));
describeWorkflowRoute('listOverdue', {
  summary: 'List overdue workflow assignments',
  description: 'Returns current overdue assignments in the authenticated tenant, sorted by deadline and limited to 100.',
}, {
  responses: [
    {
      status: 200,
      description: 'Current overdue assignments; the result contains at most 100 items.',
      schema: overdueWorkflowAssignmentListResponseSchema,
    },
    { status: 401, description: 'A valid bearer access token is required.' },
    { status: 403, description: 'The user does not have workflow:read permission.' },
  ],
});

module.exports = { WorkflowController };
