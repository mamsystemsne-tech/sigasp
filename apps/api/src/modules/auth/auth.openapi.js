'use strict';

const uuid = { type: 'string', format: 'uuid' };
const timestamp = { type: 'string', format: 'date-time' };
const roles = [
  'ORG_ADMIN',
  'STOCK_MANAGER',
  'STOCK_VIEWER',
  'WORKFLOW_MANAGER',
  'PROCUREMENT_MANAGER',
  'FINANCE_MANAGER',
  'FINANCE_VIEWER',
];
const mfaCodePattern = '^(?:\\d{6}|(?:[A-F0-9]{4}-){4}[A-F0-9]{4})$';

const loginRequestSchema = {
  type: 'object',
  required: ['tenantCode', 'email', 'password'],
  properties: {
    tenantCode: { type: 'string', minLength: 1, maxLength: 80 },
    email: { type: 'string', format: 'email', maxLength: 254 },
    password: { type: 'string', minLength: 1, maxLength: 1024, format: 'password' },
    mfaCode: { type: 'string', pattern: mfaCodePattern, description: 'Optional six-digit TOTP or formatted one-time recovery code.' },
  },
};

const refreshRequestSchema = {
  type: 'object',
  required: ['refreshToken'],
  properties: {
    refreshToken: { type: 'string', minLength: 1, maxLength: 256, format: 'password' },
  },
};

const logoutRequestSchema = refreshRequestSchema;

const createUserRequestSchema = {
  type: 'object',
  required: ['email', 'displayName', 'password', 'role'],
  properties: {
    email: { type: 'string', format: 'email', maxLength: 254 },
    displayName: { type: 'string', minLength: 1, maxLength: 180 },
    password: { type: 'string', minLength: 12, maxLength: 1024, format: 'password' },
    role: { type: 'string', enum: roles },
  },
};

const mfaEnrollmentRequestSchema = {
  type: 'object',
  required: ['password'],
  properties: {
    password: { type: 'string', minLength: 12, maxLength: 1024, format: 'password' },
  },
};

const mfaVerificationRequestSchema = {
  type: 'object',
  required: ['code'],
  properties: {
    code: { type: 'string', pattern: mfaCodePattern },
  },
};

const mfaDisableRequestSchema = {
  type: 'object',
  required: ['password', 'code'],
  properties: {
    password: { type: 'string', minLength: 12, maxLength: 1024, format: 'password' },
    code: { type: 'string', pattern: mfaCodePattern },
  },
};

const mfaRecoveryRequestSchema = {
  type: 'object',
  required: ['currentPassword', 'mfaCode', 'caseReference'],
  properties: {
    currentPassword: { type: 'string', minLength: 12, maxLength: 1024, format: 'password' },
    mfaCode: { type: 'string', pattern: mfaCodePattern },
    caseReference: { type: 'string', minLength: 1, maxLength: 100, pattern: '^[A-Za-z0-9][A-Za-z0-9._:/-]{0,99}$' },
  },
};

const mfaPolicyRequestSchema = {
  type: 'object',
  required: ['requiredRoles'],
  properties: {
    requiredRoles: {
      type: 'array',
      maxItems: 7,
      uniqueItems: true,
      items: { type: 'string', enum: roles },
    },
  },
};

const passwordRecoveryIssueRequestSchema = {
  type: 'object',
  required: ['email', 'currentPassword'],
  properties: {
    email: { type: 'string', format: 'email', maxLength: 254 },
    currentPassword: { type: 'string', minLength: 12, maxLength: 1024, format: 'password' },
  },
};

const passwordRecoveryCompleteRequestSchema = {
  type: 'object',
  required: ['tenantCode', 'email', 'recoveryToken', 'password'],
  properties: {
    tenantCode: { type: 'string', minLength: 1, maxLength: 80 },
    email: { type: 'string', format: 'email', maxLength: 254 },
    recoveryToken: { type: 'string', pattern: '^[A-Za-z0-9_-]{43}$', format: 'password' },
    password: { type: 'string', minLength: 12, maxLength: 1024, format: 'password' },
  },
};

const apiKeyCreateRequestSchema = {
  type: 'object',
  required: ['name', 'permissions', 'currentPassword', 'mfaCode'],
  properties: {
    name: { type: 'string', minLength: 2, maxLength: 80 },
    permissions: {
      type: 'array',
      minItems: 1,
      maxItems: 20,
      uniqueItems: true,
      items: { type: 'string', pattern: '^[a-z][a-z0-9:-]{1,99}$' },
      description: 'Must be a subset of the owner’s current permissions; administrative, user-management, and offline-device-management scopes are disallowed.',
    },
    expiresInDays: { type: 'integer', minimum: 1, maximum: 90, default: 30 },
    currentPassword: { type: 'string', minLength: 12, maxLength: 1024, format: 'password' },
    mfaCode: { type: 'string', pattern: mfaCodePattern },
  },
};

const apiKeyRevokeRequestSchema = {
  type: 'object',
  required: ['currentPassword', 'mfaCode'],
  properties: {
    currentPassword: { type: 'string', minLength: 12, maxLength: 1024, format: 'password' },
    mfaCode: { type: 'string', pattern: mfaCodePattern },
  },
};

const publicUserResponseSchema = {
  type: 'object',
  required: ['id', 'tenantId', 'email', 'displayName', 'roles', 'permissions'],
  properties: {
    id: uuid,
    tenantId: uuid,
    email: { type: 'string', format: 'email' },
    displayName: { type: 'string' },
    roles: { type: 'array', items: { type: 'string', enum: roles } },
    permissions: { type: 'array', items: { type: 'string' } },
  },
};

const tokenResponseSchema = {
  type: 'object',
  required: [
    'accessToken',
    'expiresIn',
    'refreshToken',
    'refreshExpiresAt',
    'mfaEnrollmentRequired',
    'user',
  ],
  properties: {
    accessToken: { type: 'string', description: 'Short-lived bearer JWT.' },
    expiresIn: { type: 'integer', minimum: 1, description: 'Access-token lifetime in seconds.' },
    refreshToken: { type: 'string', format: 'password', description: 'Opaque rotating refresh credential.' },
    refreshExpiresAt: timestamp,
    mfaEnrollmentRequired: { type: 'boolean' },
    user: publicUserResponseSchema,
  },
};

const principalResponseSchema = {
  ...publicUserResponseSchema,
  required: [
    ...publicUserResponseSchema.required,
    'sub',
    'mfaEnrollmentRequired',
  ],
  properties: {
    ...publicUserResponseSchema.properties,
    sub: uuid,
    mfaEnrollmentRequired: { type: 'boolean' },
    apiKeyId: uuid,
    authenticationMethod: { type: 'string' },
  },
};

const createdUserResponseSchema = {
  type: 'object',
  required: ['id', 'tenant_id', 'email', 'display_name', 'created_at', 'roles'],
  properties: {
    id: uuid,
    tenant_id: uuid,
    email: { type: 'string', format: 'email' },
    display_name: { type: 'string' },
    created_at: timestamp,
    roles: { type: 'array', items: { type: 'string', enum: roles } },
  },
};

const userListResponseSchema = {
  type: 'object',
  required: ['data', 'pagination'],
  properties: {
    data: { type: 'array', items: {
      type: 'object', required: ['id', 'email', 'display_name', 'is_active', 'version', 'created_at', 'roles'],
      properties: {
        id: uuid, email: { type: 'string', format: 'email' }, display_name: { type: 'string' },
        is_active: { type: 'boolean' }, version: { type: 'integer', minimum: 1 }, created_at: timestamp,
        roles: { type: 'array', items: { type: 'string', enum: roles } },
      },
    } },
    pagination: {
      type: 'object', required: ['page', 'limit', 'total', 'pages'],
      properties: {
        page: { type: 'integer', minimum: 1 }, limit: { type: 'integer', minimum: 1, maximum: 100 },
        total: { type: 'integer', minimum: 0 }, pages: { type: 'integer', minimum: 0 },
      },
    },
  },
};

const updateUserRequestSchema = {
  type: 'object',
  required: ['expectedVersion'],
  additionalProperties: false,
  properties: {
    expectedVersion: { type: 'integer', minimum: 1 },
    displayName: { type: 'string', minLength: 1, maxLength: 180 },
    isActive: { type: 'boolean' },
  },
  description: 'At least one of displayName or isActive must be supplied. Deactivation revokes active sessions; the current user and the last active tenant administrator cannot be deactivated.',
};

const updatedUserResponseSchema = {
  type: 'object',
  required: ['id', 'email', 'display_name', 'is_active', 'version', 'created_at', 'roles'],
  properties: {
    id: uuid, email: { type: 'string', format: 'email' }, display_name: { type: 'string' },
    is_active: { type: 'boolean' }, version: { type: 'integer', minimum: 1 }, created_at: timestamp,
    roles: { type: 'array', items: { type: 'string', enum: roles } },
  },
};

const mfaEnrollmentResponseSchema = {
  type: 'object',
  required: ['secret', 'provisioningUri', 'enrollmentExpiresAt'],
  properties: {
    secret: { type: 'string', pattern: '^[A-Z2-7]{32}$', description: 'TOTP secret; show only during enrollment.' },
    provisioningUri: { type: 'string', format: 'uri', description: 'otpauth provisioning URI; treat as a secret.' },
    enrollmentExpiresAt: timestamp,
  },
};

const mfaEnabledResponseSchema = {
  type: 'object',
  required: ['enabled', 'recoveryCodes'],
  properties: {
    enabled: { type: 'boolean', enum: [true] },
    recoveryCodes: {
      type: 'array',
      minItems: 10,
      maxItems: 10,
      description: 'One-time recovery codes displayed only at activation.',
      items: { type: 'string', pattern: '^(?:[A-F0-9]{4}-){4}[A-F0-9]{4}$' },
    },
  },
};

const mfaDisabledResponseSchema = {
  type: 'object',
  required: ['disabled', 'sessionsRevoked'],
  properties: {
    disabled: { type: 'boolean', enum: [true] },
    sessionsRevoked: { type: 'boolean', enum: [true] },
  },
};

const mfaRecoveryRequestResponseSchema = {
  type: 'object',
  required: ['requestId', 'approvalRequired', 'expiresAt'],
  properties: {
    requestId: uuid,
    approvalRequired: { type: 'boolean', enum: [true] },
    expiresAt: timestamp,
  },
};

const mfaRecoveryListItemResponseSchema = {
  type: 'object',
  required: [
    'id',
    'target_user_id',
    'target_display_name',
    'requested_by_user_id',
    'requested_by_display_name',
    'case_reference',
    'created_at',
    'expires_at',
  ],
  properties: {
    id: uuid,
    target_user_id: uuid,
    target_display_name: { type: 'string' },
    requested_by_user_id: uuid,
    requested_by_display_name: { type: 'string' },
    case_reference: { type: 'string' },
    created_at: timestamp,
    expires_at: timestamp,
  },
};

const mfaRecoveryApprovalResponseSchema = {
  type: 'object',
  required: ['mfaReset', 'sessionsRevoked'],
  properties: {
    mfaReset: { type: 'boolean', enum: [true] },
    sessionsRevoked: { type: 'boolean', enum: [true] },
  },
};

const mfaPolicyResponseSchema = {
  type: 'object',
  required: ['requiredRoles'],
  properties: {
    requiredRoles: {
      type: 'array',
      maxItems: 7,
      items: { type: 'string', enum: roles },
    },
  },
};

const passwordRecoveryIssueResponseSchema = {
  type: 'object',
  required: ['recoveryToken', 'expiresAt'],
  properties: {
    recoveryToken: { type: 'string', pattern: '^[A-Za-z0-9_-]{43}$', format: 'password', description: 'One-time token returned once for approved out-of-band delivery.' },
    expiresAt: timestamp,
  },
};

const passwordRecoveryCompleteResponseSchema = {
  type: 'object',
  required: ['recovered', 'sessionsRevoked'],
  properties: {
    recovered: { type: 'boolean', enum: [true] },
    sessionsRevoked: { type: 'boolean', enum: [true] },
  },
};

const apiKeyCreatedResponseSchema = {
  type: 'object',
  required: ['id', 'name', 'permissions', 'expiresAt', 'apiKey'],
  properties: {
    id: uuid,
    name: { type: 'string' },
    permissions: { type: 'array', items: { type: 'string' } },
    expiresAt: timestamp,
    apiKey: { type: 'string', format: 'password', description: 'Bearer credential disclosed only once at creation.' },
  },
};

const apiKeyResponseSchema = {
  type: 'object',
  required: ['id', 'name', 'permissions', 'created_at', 'expires_at', 'last_used_at', 'revoked_at'],
  properties: {
    id: uuid,
    name: { type: 'string' },
    permissions: { type: 'array', items: { type: 'string' } },
    created_at: timestamp,
    expires_at: timestamp,
    last_used_at: { ...timestamp, nullable: true },
    revoked_at: { ...timestamp, nullable: true },
  },
};

const apiKeyListResponseSchema = {
  type: 'object',
  required: ['data', 'pagination'],
  properties: {
    data: { type: 'array', items: apiKeyResponseSchema },
    pagination: {
      type: 'object',
      required: ['page', 'limit', 'total', 'pages'],
      properties: {
        page: { type: 'integer', minimum: 1 },
        limit: { type: 'integer', minimum: 1, maximum: 100 },
        total: { type: 'integer', minimum: 0 },
        pages: { type: 'integer', minimum: 0 },
      },
    },
  },
};

const apiKeyListQueryParameters = [
  { name: 'page', schema: { type: 'integer', minimum: 1, default: 1 }, description: '1-based page number.' },
  { name: 'limit', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 }, description: 'Number of API keys per page.' },
];

const apiKeyRevokedResponseSchema = {
  type: 'object',
  required: ['revoked'],
  properties: {
    revoked: { type: 'boolean', enum: [true] },
  },
};

module.exports = {
  apiKeyCreateRequestSchema,
  apiKeyCreatedResponseSchema,
  apiKeyListQueryParameters,
  apiKeyListResponseSchema,
  apiKeyRevokeRequestSchema,
  apiKeyResponseSchema,
  apiKeyRevokedResponseSchema,
  createUserRequestSchema,
  createdUserResponseSchema,
  userListResponseSchema,
  updateUserRequestSchema,
  updatedUserResponseSchema,
  loginRequestSchema,
  logoutRequestSchema,
  mfaDisableRequestSchema,
  mfaDisabledResponseSchema,
  mfaEnabledResponseSchema,
  mfaEnrollmentRequestSchema,
  mfaEnrollmentResponseSchema,
  mfaPolicyRequestSchema,
  mfaPolicyResponseSchema,
  mfaRecoveryApprovalResponseSchema,
  mfaRecoveryListItemResponseSchema,
  mfaRecoveryRequestSchema,
  mfaRecoveryRequestResponseSchema,
  mfaVerificationRequestSchema,
  passwordRecoveryCompleteRequestSchema,
  passwordRecoveryCompleteResponseSchema,
  passwordRecoveryIssueRequestSchema,
  passwordRecoveryIssueResponseSchema,
  principalResponseSchema,
  refreshRequestSchema,
  tokenResponseSchema,
};
