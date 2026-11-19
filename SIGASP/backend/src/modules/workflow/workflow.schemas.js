// JSON Schemas pour validation des workflows

const workflowStepSchema = {
  type: 'object',
  required: ['name'],
  additionalProperties: false,
  properties: {
    name: { type: 'string', minLength: 1 },
    ordinal: { type: 'integer' },
    meta: { type: 'object', additionalProperties: true }
  }
};

const workflowTransitionSchema = {
  type: 'object',
  required: ['from_state', 'to_state'],
  additionalProperties: false,
  properties: {
    from_state: { type: 'string', minLength: 1 },
    to_state: { type: 'string', minLength: 1 },
    guard: { type: 'object', additionalProperties: true }
  }
};

const workflowDefinitionInput = {
  type: 'object',
  required: ['name', 'steps', 'transitions'],
  additionalProperties: false,
  properties: {
    name: { type: 'string', minLength: 3 },
    description: { type: 'string' },
    metadata: { type: 'object', additionalProperties: true },
    tenant_id: { type: ['string', 'null'] },
    organization_id: { type: ['integer', 'null'] },
    steps: {
      type: 'array',
      items: workflowStepSchema,
      minItems: 1
    },
    transitions: {
      type: 'array',
      items: workflowTransitionSchema,
      minItems: 1
    }
  }
};

const workflowInstanceInput = {
  type: 'object',
  required: ['definitionId'],
  additionalProperties: false,
  properties: {
    definitionId: { type: ['integer', 'string'] },
    payload: { type: 'object', additionalProperties: true }
  }
};

const workflowTransitionRequest = {
  type: 'object',
  required: ['toState'],
  additionalProperties: false,
  properties: {
    toState: { type: 'string', minLength: 1 }
  }
};

module.exports = {
  workflowDefinitionInput,
  workflowInstanceInput,
  workflowTransitionRequest
};
