'use strict';

const uuid = { type: 'string', format: 'uuid' };
const dateTime = { type: 'string', format: 'date-time' };
const state = {
  type: 'string',
  minLength: 1,
  maxLength: 40,
  pattern: '^[A-Za-z0-9._-]+$',
};
const idempotencyKey = { type: 'string', minLength: 1, maxLength: 128 };
const reason = { type: 'string', minLength: 2, maxLength: 2000 };
const metadata = { type: 'object', additionalProperties: true, default: {} };

const workflowDefinitionRequestSchema = {
  type: 'object',
  required: ['code', 'name', 'subjectType', 'initialState', 'transitions'],
  properties: {
    code: {
      type: 'string',
      minLength: 1,
      maxLength: 80,
      pattern: '^[A-Za-z0-9._-]+$',
    },
    name: { type: 'string', minLength: 1, maxLength: 180 },
    subjectType: {
      type: 'string',
      minLength: 1,
      maxLength: 80,
      pattern: '^[A-Za-z0-9._-]+$',
    },
    initialState: state,
    transitions: {
      type: 'array',
      minItems: 1,
      maxItems: 100,
      items: {
        type: 'object',
        required: ['fromState', 'toState', 'requiredPermission'],
        properties: {
          fromState: state,
          toState: state,
          requiredPermission: { type: 'string', minLength: 1, maxLength: 100 },
          requiresDifferentActor: { type: 'boolean', default: true },
        },
      },
    },
  },
};

const workflowInstanceRequestSchema = {
  type: 'object',
  required: ['definitionId', 'subjectType', 'subjectId', 'idempotencyKey'],
  properties: {
    definitionId: uuid,
    subjectType: {
      type: 'string',
      minLength: 1,
      maxLength: 80,
      pattern: '^[A-Za-z0-9._-]+$',
    },
    subjectId: uuid,
    idempotencyKey,
    metadata,
  },
};

const workflowTransitionRequestSchema = {
  type: 'object',
  required: ['toState', 'reason', 'idempotencyKey'],
  properties: {
    toState: state,
    reason,
    idempotencyKey,
    metadata,
  },
};

const workflowAssignmentRequestSchema = {
  type: 'object',
  required: ['assigneeUserId', 'reason', 'idempotencyKey'],
  properties: {
    assigneeUserId: uuid,
    reason,
    idempotencyKey,
    dueAt: {
      type: 'string',
      format: 'date-time',
      nullable: true,
      description: 'Omitted preserves the current deadline; null clears it.',
    },
  },
};

const workflowDelegationRequestSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['assigneeUserId', 'reason', 'idempotencyKey'],
  properties: {
    assigneeUserId: uuid,
    reason,
    idempotencyKey,
  },
};

const workflowDefinitionResponseSchema = {
  type: 'object',
  required: [
    'id',
    'code',
    'name',
    'subjectType',
    'initialState',
    'createdBy',
    'createdAt',
    'transitions',
  ],
  properties: {
    id: uuid,
    code: { type: 'string' },
    name: { type: 'string' },
    subjectType: { type: 'string' },
    initialState: state,
    createdBy: { ...uuid, nullable: true },
    createdAt: dateTime,
    transitions: {
      type: 'array',
      items: {
        type: 'object',
        required: [
          'fromState',
          'toState',
          'requiredPermission',
          'requiresDifferentActor',
        ],
        properties: {
          fromState: state,
          toState: state,
          requiredPermission: { type: 'string' },
          requiresDifferentActor: { type: 'boolean' },
        },
      },
    },
  },
};

const workflowDefinitionListResponseSchema = {
  type: 'array',
  items: workflowDefinitionResponseSchema,
};

const workflowActionResponseSchema = {
  type: 'object',
  required: [
    'id',
    'fromState',
    'toState',
    'actorUserId',
    'reason',
    'metadata',
    'createdAt',
  ],
  properties: {
    id: uuid,
    fromState: state,
    toState: state,
    actorUserId: { ...uuid, nullable: true },
    reason: { type: 'string' },
    metadata,
    createdAt: dateTime,
  },
};

const workflowAssignmentHistoryResponseSchema = {
  type: 'object',
  required: [
    'id',
    'state',
    'instanceVersion',
    'assigneeUserId',
    'actorUserId',
    'eventType',
    'replacesAssignmentId',
    'deadlineAt',
    'reason',
    'createdAt',
  ],
  properties: {
    id: uuid,
    state,
    instanceVersion: { type: 'integer', minimum: 1 },
    assigneeUserId: uuid,
    actorUserId: uuid,
    eventType: { type: 'string', enum: ['assigned', 'delegated'] },
    replacesAssignmentId: { ...uuid, nullable: true },
    deadlineAt: { ...dateTime, nullable: true },
    reason: { type: 'string' },
    createdAt: dateTime,
  },
};

const currentWorkflowAssignmentResponseSchema = {
  ...workflowAssignmentHistoryResponseSchema,
  required: [...workflowAssignmentHistoryResponseSchema.required, 'idempotencyKey'],
  properties: {
    ...workflowAssignmentHistoryResponseSchema.properties,
    idempotencyKey,
  },
};

const workflowInstanceResponseSchema = {
  type: 'object',
  required: [
    'id',
    'definitionId',
    'subjectType',
    'subjectId',
    'state',
    'metadata',
    'version',
    'createdBy',
    'createdAt',
    'updatedAt',
    'actions',
    'assignments',
    'currentAssignment',
  ],
  properties: {
    id: uuid,
    definitionId: uuid,
    subjectType: { type: 'string' },
    subjectId: uuid,
    state,
    metadata,
    version: { type: 'integer', minimum: 1 },
    createdBy: { ...uuid, nullable: true },
    createdAt: dateTime,
    updatedAt: dateTime,
    actions: {
      type: 'array',
      items: workflowActionResponseSchema,
    },
    assignments: {
      type: 'array',
      items: workflowAssignmentHistoryResponseSchema,
    },
    currentAssignment: {
      ...currentWorkflowAssignmentResponseSchema,
      nullable: true,
    },
  },
};

const overdueWorkflowAssignmentResponseSchema = {
  type: 'object',
  required: [
    'instanceId',
    'definitionId',
    'subjectType',
    'subjectId',
    'state',
    'version',
    'assigneeUserId',
    'dueAt',
  ],
  properties: {
    instanceId: uuid,
    definitionId: uuid,
    subjectType: { type: 'string' },
    subjectId: uuid,
    state,
    version: { type: 'integer', minimum: 1 },
    assigneeUserId: uuid,
    dueAt: dateTime,
  },
};

const overdueWorkflowAssignmentListResponseSchema = {
  type: 'array',
  maxItems: 100,
  items: overdueWorkflowAssignmentResponseSchema,
};

const workflowAssignmentCandidateListResponseSchema = {
  type: 'array',
  maxItems: 200,
  items: {
    type: 'object',
    required: ['id', 'displayName'],
    properties: {
      id: uuid,
      displayName: { type: 'string' },
    },
  },
};

module.exports = {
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
};
