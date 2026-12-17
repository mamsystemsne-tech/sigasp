'use strict';

const {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Put,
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
  ApiTooManyRequestsResponse,
} = require('@nestjs/swagger');
const { Throttle } = require('@nestjs/throttler');
const { ZodValidationPipe } = require('../../common/zod-validation.pipe');
const {
  AllowMfaEnrollment,
  RequirePermissions,
  PublicRoute,
} = require('../../common/auth-metadata');
const { httpErrorResponseSchema } = require('../../common/openapi.responses');
const { AuthService } = require('./auth.service');
const {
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
  mfaRecoveryRequestSchema: mfaRecoveryRequestOpenApiSchema,
  mfaRecoveryRequestResponseSchema,
  mfaVerificationRequestSchema,
  passwordRecoveryCompleteRequestSchema,
  passwordRecoveryCompleteResponseSchema,
  passwordRecoveryIssueRequestSchema,
  passwordRecoveryIssueResponseSchema,
  principalResponseSchema,
  refreshRequestSchema,
  tokenResponseSchema,
} = require('./auth.openapi');
const {
  createUserSchema,
  usersListSchema,
  updateUserSchema,
  apiKeyCreateSchema,
  apiKeyRevokeSchema,
  apiKeysListSchema,
  loginSchema,
  logoutSchema,
  mfaDisableSchema,
  mfaEnrollmentSchema,
  mfaPolicySchema,
  mfaRecoveryApprovalSchema,
  mfaRecoveryRequestSchema,
  mfaVerificationSchema,
  passwordRecoveryCompleteSchema,
  passwordRecoveryIssueSchema,
  refreshSchema,
  uuidSchema,
} = require('./auth.schemas');

class AuthController {
  constructor(authService) {
    this.authService = authService;
  }

  login(body) {
    return this.authService.login(body);
  }

  refresh(body) {
    return this.authService.refresh(body);
  }

  logout(body) {
    return this.authService.logout(body);
  }

  me(request) {
    return request.user;
  }

  createUser(body, request) {
    return this.authService.createUser(request.user, body);
  }

  listUsers(query, request) {
    return this.authService.listUsers(request.user, query);
  }

  updateUser(userId, body, request) {
    return this.authService.updateUser(request.user, userId, body);
  }

  startMfaEnrollment(body, request) {
    return this.authService.startMfaEnrollment(request.user, body);
  }

  enableMfa(body, request) {
    return this.authService.enableMfa(request.user, body);
  }

  disableMfa(body, request) {
    return this.authService.disableMfa(request.user, body);
  }

  requestUserMfaRecovery(userId, body, request) {
    return this.authService.requestUserMfaRecovery(request.user, userId, body);
  }

  listMfaRecoveryRequests(request) {
    return this.authService.listMfaRecoveryRequests(request.user);
  }

  approveMfaRecoveryRequest(requestId, body, request) {
    return this.authService.approveMfaRecoveryRequest(
      request.user,
      requestId,
      body,
    );
  }

  getMfaPolicy(request) {
    return this.authService.getMfaPolicy(request.user);
  }

  updateMfaPolicy(body, request) {
    return this.authService.updateMfaPolicy(request.user, body);
  }

  issuePasswordRecovery(body, request) {
    return this.authService.issuePasswordRecovery(request.user, body);
  }

  completePasswordRecovery(body) {
    return this.authService.completePasswordRecovery(body);
  }

  createApiKey(body, request) {
    return this.authService.createApiKey(request.user, body);
  }

  listApiKeys(query, request) {
    return this.authService.listApiKeys(request.user, query);
  }

  getApiKey(keyId, request) {
    return this.authService.getApiKey(request.user, keyId);
  }

  revokeApiKey(keyId, body, request) {
    return this.authService.revokeApiKey(request.user, keyId, body);
  }
}

const AUTH_ERROR_DESCRIPTIONS = {
  400: 'The request body, query parameters, or UUID is invalid.',
  401: 'Authentication credentials are invalid, expired, or no longer valid.',
  403: 'The user lacks the required permission or step-up authentication.',
  404: 'The requested user, recovery request, or API key does not exist.',
  409: 'The request conflicts with the current authentication or MFA state.',
  429: 'The configured authentication attempt limit has been reached.',
};

function authErrorResponses(statuses) {
  return statuses.map((status) => ({
    status,
    description: status === 429
      ? 'Login attempt rate limit exceeded.'
      : AUTH_ERROR_DESCRIPTIONS[status],
    schema: httpErrorResponseSchema,
  }));
}

function describeAuthRoute(methodName, operation, details = {}) {
  const target = AuthController.prototype;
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

Inject(AuthService)(AuthController, undefined, 0);
Controller('auth')(AuthController);
ApiTags('Authentication')(AuthController);

Post('login')(AuthController.prototype, 'login', Object.getOwnPropertyDescriptor(AuthController.prototype, 'login'));
HttpCode(200)(AuthController.prototype, 'login', Object.getOwnPropertyDescriptor(AuthController.prototype, 'login'));
Body(new ZodValidationPipe(loginSchema))(AuthController.prototype, 'login', 0);
PublicRoute()(AuthController.prototype, 'login', Object.getOwnPropertyDescriptor(AuthController.prototype, 'login'));
ApiTooManyRequestsResponse({
  description: 'Login attempt rate limit exceeded.',
  schema: httpErrorResponseSchema,
})(
  AuthController.prototype,
  'login',
  Object.getOwnPropertyDescriptor(AuthController.prototype, 'login'),
);

Post('refresh')(AuthController.prototype, 'refresh', Object.getOwnPropertyDescriptor(AuthController.prototype, 'refresh'));
HttpCode(200)(AuthController.prototype, 'refresh', Object.getOwnPropertyDescriptor(AuthController.prototype, 'refresh'));
Body(new ZodValidationPipe(refreshSchema))(AuthController.prototype, 'refresh', 0);
PublicRoute()(AuthController.prototype, 'refresh', Object.getOwnPropertyDescriptor(AuthController.prototype, 'refresh'));

Post('logout')(AuthController.prototype, 'logout', Object.getOwnPropertyDescriptor(AuthController.prototype, 'logout'));
HttpCode(200)(AuthController.prototype, 'logout', Object.getOwnPropertyDescriptor(AuthController.prototype, 'logout'));
Body(new ZodValidationPipe(logoutSchema))(AuthController.prototype, 'logout', 0);
PublicRoute()(AuthController.prototype, 'logout', Object.getOwnPropertyDescriptor(AuthController.prototype, 'logout'));

Get('me')(AuthController.prototype, 'me', Object.getOwnPropertyDescriptor(AuthController.prototype, 'me'));
Req()(AuthController.prototype, 'me', 0);
RequirePermissions('auth:read')(AuthController.prototype, 'me', Object.getOwnPropertyDescriptor(AuthController.prototype, 'me'));
ApiBearerAuth()(AuthController.prototype, 'me', Object.getOwnPropertyDescriptor(AuthController.prototype, 'me'));

Post('users')(AuthController.prototype, 'createUser', Object.getOwnPropertyDescriptor(AuthController.prototype, 'createUser'));
Body(new ZodValidationPipe(createUserSchema))(AuthController.prototype, 'createUser', 0);
Req()(AuthController.prototype, 'createUser', 1);
RequirePermissions('users:create')(AuthController.prototype, 'createUser', Object.getOwnPropertyDescriptor(AuthController.prototype, 'createUser'));
ApiBearerAuth()(AuthController.prototype, 'createUser', Object.getOwnPropertyDescriptor(AuthController.prototype, 'createUser'));

Get('users')(AuthController.prototype, 'listUsers', Object.getOwnPropertyDescriptor(AuthController.prototype, 'listUsers'));
Query(new ZodValidationPipe(usersListSchema))(AuthController.prototype, 'listUsers', 0);
Req()(AuthController.prototype, 'listUsers', 1);
RequirePermissions('users:read')(AuthController.prototype, 'listUsers', Object.getOwnPropertyDescriptor(AuthController.prototype, 'listUsers'));
ApiBearerAuth()(AuthController.prototype, 'listUsers', Object.getOwnPropertyDescriptor(AuthController.prototype, 'listUsers'));

Patch('users/:userId')(AuthController.prototype, 'updateUser', Object.getOwnPropertyDescriptor(AuthController.prototype, 'updateUser'));
Param('userId', new ZodValidationPipe(uuidSchema))(AuthController.prototype, 'updateUser', 0);
Body(new ZodValidationPipe(updateUserSchema))(AuthController.prototype, 'updateUser', 1);
Req()(AuthController.prototype, 'updateUser', 2);
RequirePermissions('users:update')(AuthController.prototype, 'updateUser', Object.getOwnPropertyDescriptor(AuthController.prototype, 'updateUser'));
ApiBearerAuth()(AuthController.prototype, 'updateUser', Object.getOwnPropertyDescriptor(AuthController.prototype, 'updateUser'));

Post('mfa/enrollment')(AuthController.prototype, 'startMfaEnrollment', Object.getOwnPropertyDescriptor(AuthController.prototype, 'startMfaEnrollment'));
HttpCode(200)(AuthController.prototype, 'startMfaEnrollment', Object.getOwnPropertyDescriptor(AuthController.prototype, 'startMfaEnrollment'));
Body(new ZodValidationPipe(mfaEnrollmentSchema))(AuthController.prototype, 'startMfaEnrollment', 0);
Req()(AuthController.prototype, 'startMfaEnrollment', 1);
AllowMfaEnrollment()(AuthController.prototype, 'startMfaEnrollment', Object.getOwnPropertyDescriptor(AuthController.prototype, 'startMfaEnrollment'));
ApiBearerAuth()(AuthController.prototype, 'startMfaEnrollment', Object.getOwnPropertyDescriptor(AuthController.prototype, 'startMfaEnrollment'));

Post('mfa/enable')(AuthController.prototype, 'enableMfa', Object.getOwnPropertyDescriptor(AuthController.prototype, 'enableMfa'));
HttpCode(200)(AuthController.prototype, 'enableMfa', Object.getOwnPropertyDescriptor(AuthController.prototype, 'enableMfa'));
Body(new ZodValidationPipe(mfaVerificationSchema))(AuthController.prototype, 'enableMfa', 0);
Req()(AuthController.prototype, 'enableMfa', 1);
AllowMfaEnrollment()(AuthController.prototype, 'enableMfa', Object.getOwnPropertyDescriptor(AuthController.prototype, 'enableMfa'));
ApiBearerAuth()(AuthController.prototype, 'enableMfa', Object.getOwnPropertyDescriptor(AuthController.prototype, 'enableMfa'));

Post('mfa/disable')(AuthController.prototype, 'disableMfa', Object.getOwnPropertyDescriptor(AuthController.prototype, 'disableMfa'));
HttpCode(200)(AuthController.prototype, 'disableMfa', Object.getOwnPropertyDescriptor(AuthController.prototype, 'disableMfa'));
Body(new ZodValidationPipe(mfaDisableSchema))(AuthController.prototype, 'disableMfa', 0);
Req()(AuthController.prototype, 'disableMfa', 1);
ApiBearerAuth()(AuthController.prototype, 'disableMfa', Object.getOwnPropertyDescriptor(AuthController.prototype, 'disableMfa'));

Post('users/:userId/mfa/recovery-requests')(AuthController.prototype, 'requestUserMfaRecovery', Object.getOwnPropertyDescriptor(AuthController.prototype, 'requestUserMfaRecovery'));
HttpCode(201)(AuthController.prototype, 'requestUserMfaRecovery', Object.getOwnPropertyDescriptor(AuthController.prototype, 'requestUserMfaRecovery'));
Param('userId', new ZodValidationPipe(uuidSchema))(AuthController.prototype, 'requestUserMfaRecovery', 0);
Body(new ZodValidationPipe(mfaRecoveryRequestSchema))(AuthController.prototype, 'requestUserMfaRecovery', 1);
Req()(AuthController.prototype, 'requestUserMfaRecovery', 2);
RequirePermissions('users:mfa:recover')(AuthController.prototype, 'requestUserMfaRecovery', Object.getOwnPropertyDescriptor(AuthController.prototype, 'requestUserMfaRecovery'));
ApiBearerAuth()(AuthController.prototype, 'requestUserMfaRecovery', Object.getOwnPropertyDescriptor(AuthController.prototype, 'requestUserMfaRecovery'));

Get('mfa/recovery-requests')(AuthController.prototype, 'listMfaRecoveryRequests', Object.getOwnPropertyDescriptor(AuthController.prototype, 'listMfaRecoveryRequests'));
Req()(AuthController.prototype, 'listMfaRecoveryRequests', 0);
RequirePermissions('users:mfa:recover')(AuthController.prototype, 'listMfaRecoveryRequests', Object.getOwnPropertyDescriptor(AuthController.prototype, 'listMfaRecoveryRequests'));
ApiBearerAuth()(AuthController.prototype, 'listMfaRecoveryRequests', Object.getOwnPropertyDescriptor(AuthController.prototype, 'listMfaRecoveryRequests'));

Post('mfa/recovery-requests/:requestId/approve')(AuthController.prototype, 'approveMfaRecoveryRequest', Object.getOwnPropertyDescriptor(AuthController.prototype, 'approveMfaRecoveryRequest'));
HttpCode(200)(AuthController.prototype, 'approveMfaRecoveryRequest', Object.getOwnPropertyDescriptor(AuthController.prototype, 'approveMfaRecoveryRequest'));
Param('requestId', new ZodValidationPipe(uuidSchema))(AuthController.prototype, 'approveMfaRecoveryRequest', 0);
Body(new ZodValidationPipe(mfaRecoveryApprovalSchema))(AuthController.prototype, 'approveMfaRecoveryRequest', 1);
Req()(AuthController.prototype, 'approveMfaRecoveryRequest', 2);
RequirePermissions('users:mfa:recover')(AuthController.prototype, 'approveMfaRecoveryRequest', Object.getOwnPropertyDescriptor(AuthController.prototype, 'approveMfaRecoveryRequest'));
ApiBearerAuth()(AuthController.prototype, 'approveMfaRecoveryRequest', Object.getOwnPropertyDescriptor(AuthController.prototype, 'approveMfaRecoveryRequest'));

Get('mfa/policy')(AuthController.prototype, 'getMfaPolicy', Object.getOwnPropertyDescriptor(AuthController.prototype, 'getMfaPolicy'));
Req()(AuthController.prototype, 'getMfaPolicy', 0);
RequirePermissions('auth:mfa:manage')(AuthController.prototype, 'getMfaPolicy', Object.getOwnPropertyDescriptor(AuthController.prototype, 'getMfaPolicy'));
ApiBearerAuth()(AuthController.prototype, 'getMfaPolicy', Object.getOwnPropertyDescriptor(AuthController.prototype, 'getMfaPolicy'));

Put('mfa/policy')(AuthController.prototype, 'updateMfaPolicy', Object.getOwnPropertyDescriptor(AuthController.prototype, 'updateMfaPolicy'));
Body(new ZodValidationPipe(mfaPolicySchema))(AuthController.prototype, 'updateMfaPolicy', 0);
Req()(AuthController.prototype, 'updateMfaPolicy', 1);
RequirePermissions('auth:mfa:manage')(AuthController.prototype, 'updateMfaPolicy', Object.getOwnPropertyDescriptor(AuthController.prototype, 'updateMfaPolicy'));
ApiBearerAuth()(AuthController.prototype, 'updateMfaPolicy', Object.getOwnPropertyDescriptor(AuthController.prototype, 'updateMfaPolicy'));

Post('users/password-recovery')(AuthController.prototype, 'issuePasswordRecovery', Object.getOwnPropertyDescriptor(AuthController.prototype, 'issuePasswordRecovery'));
HttpCode(200)(AuthController.prototype, 'issuePasswordRecovery', Object.getOwnPropertyDescriptor(AuthController.prototype, 'issuePasswordRecovery'));
Body(new ZodValidationPipe(passwordRecoveryIssueSchema))(AuthController.prototype, 'issuePasswordRecovery', 0);
Req()(AuthController.prototype, 'issuePasswordRecovery', 1);
RequirePermissions('users:recover')(AuthController.prototype, 'issuePasswordRecovery', Object.getOwnPropertyDescriptor(AuthController.prototype, 'issuePasswordRecovery'));
ApiBearerAuth()(AuthController.prototype, 'issuePasswordRecovery', Object.getOwnPropertyDescriptor(AuthController.prototype, 'issuePasswordRecovery'));

Post('password-recovery/complete')(AuthController.prototype, 'completePasswordRecovery', Object.getOwnPropertyDescriptor(AuthController.prototype, 'completePasswordRecovery'));
HttpCode(200)(AuthController.prototype, 'completePasswordRecovery', Object.getOwnPropertyDescriptor(AuthController.prototype, 'completePasswordRecovery'));
Body(new ZodValidationPipe(passwordRecoveryCompleteSchema))(AuthController.prototype, 'completePasswordRecovery', 0);
PublicRoute()(AuthController.prototype, 'completePasswordRecovery', Object.getOwnPropertyDescriptor(AuthController.prototype, 'completePasswordRecovery'));
Throttle({ default: { limit: 5, ttl: 900_000 } })(AuthController.prototype, 'completePasswordRecovery', Object.getOwnPropertyDescriptor(AuthController.prototype, 'completePasswordRecovery'));
ApiTooManyRequestsResponse({
  description: 'Password recovery attempt limit exceeded.',
  schema: httpErrorResponseSchema,
})(
  AuthController.prototype,
  'completePasswordRecovery',
  Object.getOwnPropertyDescriptor(AuthController.prototype, 'completePasswordRecovery'),
);

Post('api-keys')(AuthController.prototype, 'createApiKey', Object.getOwnPropertyDescriptor(AuthController.prototype, 'createApiKey'));
HttpCode(201)(AuthController.prototype, 'createApiKey', Object.getOwnPropertyDescriptor(AuthController.prototype, 'createApiKey'));
Body(new ZodValidationPipe(apiKeyCreateSchema))(AuthController.prototype, 'createApiKey', 0);
Req()(AuthController.prototype, 'createApiKey', 1);
RequirePermissions('api-keys:manage')(AuthController.prototype, 'createApiKey', Object.getOwnPropertyDescriptor(AuthController.prototype, 'createApiKey'));
ApiBearerAuth()(AuthController.prototype, 'createApiKey', Object.getOwnPropertyDescriptor(AuthController.prototype, 'createApiKey'));

Get('api-keys')(AuthController.prototype, 'listApiKeys', Object.getOwnPropertyDescriptor(AuthController.prototype, 'listApiKeys'));
Query(new ZodValidationPipe(apiKeysListSchema))(AuthController.prototype, 'listApiKeys', 0);
Req()(AuthController.prototype, 'listApiKeys', 1);
RequirePermissions('api-keys:manage')(AuthController.prototype, 'listApiKeys', Object.getOwnPropertyDescriptor(AuthController.prototype, 'listApiKeys'));
ApiBearerAuth()(AuthController.prototype, 'listApiKeys', Object.getOwnPropertyDescriptor(AuthController.prototype, 'listApiKeys'));

Get('api-keys/:keyId')(AuthController.prototype, 'getApiKey', Object.getOwnPropertyDescriptor(AuthController.prototype, 'getApiKey'));
Param('keyId', new ZodValidationPipe(uuidSchema))(AuthController.prototype, 'getApiKey', 0);
Req()(AuthController.prototype, 'getApiKey', 1);
RequirePermissions('api-keys:manage')(AuthController.prototype, 'getApiKey', Object.getOwnPropertyDescriptor(AuthController.prototype, 'getApiKey'));
ApiBearerAuth()(AuthController.prototype, 'getApiKey', Object.getOwnPropertyDescriptor(AuthController.prototype, 'getApiKey'));

Post('api-keys/:keyId/revoke')(AuthController.prototype, 'revokeApiKey', Object.getOwnPropertyDescriptor(AuthController.prototype, 'revokeApiKey'));
HttpCode(200)(AuthController.prototype, 'revokeApiKey', Object.getOwnPropertyDescriptor(AuthController.prototype, 'revokeApiKey'));
Param('keyId', new ZodValidationPipe(uuidSchema))(AuthController.prototype, 'revokeApiKey', 0);
Body(new ZodValidationPipe(apiKeyRevokeSchema))(AuthController.prototype, 'revokeApiKey', 1);
Req()(AuthController.prototype, 'revokeApiKey', 2);
RequirePermissions('api-keys:manage')(AuthController.prototype, 'revokeApiKey', Object.getOwnPropertyDescriptor(AuthController.prototype, 'revokeApiKey'));
ApiBearerAuth()(AuthController.prototype, 'revokeApiKey', Object.getOwnPropertyDescriptor(AuthController.prototype, 'revokeApiKey'));

describeAuthRoute('login', {
  summary: 'Authenticate a user',
  description: 'Exchanges tenant code, email, password, and optional MFA code for an access token and rotating refresh token.',
}, {
  body: { description: 'User credentials and optional second factor.', schema: loginRequestSchema },
  responses: [
    { status: 200, description: 'Access and refresh tokens with the public user profile.', schema: tokenResponseSchema },
    ...authErrorResponses([400, 401]),
  ],
});

describeAuthRoute('refresh', {
  summary: 'Rotate a refresh token',
  description: 'Consumes the current refresh token once and returns a replacement token pair.',
}, {
  body: { description: 'Current opaque refresh token.', schema: refreshRequestSchema },
  responses: [
    { status: 200, description: 'A new access token and rotated refresh token.', schema: tokenResponseSchema },
    ...authErrorResponses([400, 401]),
  ],
});

describeAuthRoute('logout', {
  summary: 'Revoke a refresh token',
  description: 'Revokes the session associated with the supplied refresh token; invalid tokens return loggedOut=false.',
}, {
  body: { description: 'Refresh token for the session to revoke.', schema: logoutRequestSchema },
  responses: [
    { status: 200, description: 'Whether the session was revoked.', schema: {
      type: 'object',
      required: ['loggedOut'],
      properties: { loggedOut: { type: 'boolean' } },
    } },
    ...authErrorResponses([400]),
  ],
});

describeAuthRoute('me', {
  summary: 'Get the authenticated principal',
  description: 'Returns the current user, tenant, roles, permissions, and authentication context.',
}, {
  responses: [
    { status: 200, description: 'The authenticated principal.', schema: principalResponseSchema },
    ...authErrorResponses([401, 403]),
  ],
});

describeAuthRoute('createUser', {
  summary: 'Create a tenant user',
  description: 'Creates a user and assigns one supported role. Requires users:create.',
}, {
  body: { description: 'Email, display name, password, and role.', schema: createUserRequestSchema },
  responses: [
    { status: 201, description: 'The created user. Command response fields use database snake_case.', schema: createdUserResponseSchema },
    ...authErrorResponses([400, 401, 403, 409]),
  ],
});

describeAuthRoute('listUsers', {
  summary: 'List tenant users',
  description: 'Returns paginated user metadata and assigned roles. Requires users:read.',
}, {
  queries: [
    { name: 'page', schema: { type: 'integer', minimum: 1, default: 1 } },
    { name: 'limit', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
    { name: 'search', schema: { type: 'string', maxLength: 120 } },
    { name: 'isActive', schema: { type: 'boolean' } },
  ],
  responses: [
    { status: 200, description: 'Paginated tenant user metadata.', schema: userListResponseSchema },
    ...authErrorResponses([400, 401, 403]),
  ],
});

describeAuthRoute('updateUser', {
  summary: 'Update or deactivate a tenant user',
  description: 'Requires users:update. Version checks prevent lost updates; deactivation revokes the target user sessions.',
}, {
  parameter: { name: 'userId', description: 'Tenant user UUID.', schema: { type: 'string', format: 'uuid' } },
  body: { description: 'Versioned user fields to update.', schema: updateUserRequestSchema },
  responses: [
    { status: 200, description: 'Updated tenant user metadata.', schema: updatedUserResponseSchema },
    ...authErrorResponses([400, 401, 403, 404, 409]),
  ],
});

describeAuthRoute('startMfaEnrollment', {
  summary: 'Start MFA enrollment',
  description: 'Requires the current password and returns a five-minute TOTP enrollment secret and provisioning URI. Both values are sensitive and shown only during enrollment.',
}, {
  body: { description: 'Current password.', schema: mfaEnrollmentRequestSchema },
  responses: [
    { status: 200, description: 'TOTP enrollment material and expiration.', schema: mfaEnrollmentResponseSchema },
    ...authErrorResponses([400, 401, 403, 409]),
  ],
});

describeAuthRoute('enableMfa', {
  summary: 'Enable MFA',
  description: 'Confirms TOTP enrollment and returns ten one-time recovery codes, which are shown only once.',
}, {
  body: { description: 'TOTP confirmation code.', schema: mfaVerificationRequestSchema },
  responses: [
    { status: 200, description: 'MFA status and one-time recovery codes.', schema: mfaEnabledResponseSchema },
    ...authErrorResponses([400, 401, 403, 409]),
  ],
});

describeAuthRoute('disableMfa', {
  summary: 'Disable MFA',
  description: 'Requires the current password and a valid TOTP or unused recovery code; active sessions are revoked.',
}, {
  body: { description: 'Current password and one-time MFA code.', schema: mfaDisableRequestSchema },
  responses: [
    { status: 200, description: 'MFA disablement and session revocation result.', schema: mfaDisabledResponseSchema },
    ...authErrorResponses([400, 401, 403, 409]),
  ],
});

describeAuthRoute('requestUserMfaRecovery', {
  summary: 'Request another user’s MFA recovery',
  description: 'Requires an administrator password and MFA step-up; creates a 30-minute request for a second, distinct MFA administrator to approve.',
}, {
  parameter: {
    name: 'userId',
    required: true,
    description: 'Target user UUID.',
    schema: { type: 'string', format: 'uuid' },
  },
  body: { description: 'Current administrator credentials, one-time MFA code, and case reference.', schema: mfaRecoveryRequestOpenApiSchema },
  responses: [
    { status: 201, description: 'The recovery request ID and expiration.', schema: mfaRecoveryRequestResponseSchema },
    ...authErrorResponses([400, 401, 403, 404, 409]),
  ],
});

describeAuthRoute('listMfaRecoveryRequests', {
  summary: 'List pending MFA recovery requests',
  description: 'Returns up to 100 unexpired pending requests from other administrators in this tenant.',
}, {
  responses: [
    { status: 200, description: 'Pending requests eligible for a distinct administrator’s approval.', schema: {
      type: 'array',
      maxItems: 100,
      items: mfaRecoveryListItemResponseSchema,
    } },
    ...authErrorResponses([401, 403]),
  ],
});

describeAuthRoute('approveMfaRecoveryRequest', {
  summary: 'Approve an MFA recovery request',
  description: 'A second, distinct MFA administrator must provide a current password, one-time MFA step-up, and matching case reference.',
}, {
  parameter: {
    name: 'requestId',
    required: true,
    description: 'MFA recovery request UUID.',
    schema: { type: 'string', format: 'uuid' },
  },
  body: { description: 'Approver credentials, one-time MFA code, and the matching case reference.', schema: mfaRecoveryRequestOpenApiSchema },
  responses: [
    { status: 200, description: 'MFA reset and session revocation result.', schema: mfaRecoveryApprovalResponseSchema },
    ...authErrorResponses([400, 401, 403, 404, 409]),
  ],
});

describeAuthRoute('getMfaPolicy', {
  summary: 'Get the tenant MFA policy',
  description: 'Requires auth:mfa:manage.',
}, {
  responses: [
    { status: 200, description: 'Roles required to enroll in MFA.', schema: mfaPolicyResponseSchema },
    ...authErrorResponses([401, 403]),
  ],
});

describeAuthRoute('updateMfaPolicy', {
  summary: 'Update the tenant MFA policy',
  description: 'Sets the roles required to use MFA; an empty list disables mandatory enrollment.',
}, {
  body: { description: 'Unique role codes required to enroll in MFA.', schema: mfaPolicyRequestSchema },
  responses: [
    { status: 200, description: 'The updated tenant MFA policy.', schema: mfaPolicyResponseSchema },
    ...authErrorResponses([400, 401, 403]),
  ],
});

describeAuthRoute('issuePasswordRecovery', {
  summary: 'Issue a password recovery token',
  description: 'An administrator revalidates their password and returns a 15-minute one-time token for approved out-of-band delivery. The token is disclosed only once.',
}, {
  body: { description: 'Target email and current administrator password.', schema: passwordRecoveryIssueRequestSchema },
  responses: [
    { status: 200, description: 'One-time recovery token and expiration.', schema: passwordRecoveryIssueResponseSchema },
    ...authErrorResponses([400, 401, 403, 404]),
  ],
});

describeAuthRoute('completePasswordRecovery', {
  summary: 'Complete password recovery',
  description: 'Public, rate-limited endpoint that consumes the one-time token, updates the password, and revokes existing sessions; MFA remains enabled.',
}, {
  body: { description: 'Tenant, account, one-time recovery token, and new password.', schema: passwordRecoveryCompleteRequestSchema },
  responses: [
    { status: 200, description: 'Password recovery and session revocation result.', schema: passwordRecoveryCompleteResponseSchema },
    ...authErrorResponses([400, 401]),
  ],
});

describeAuthRoute('createApiKey', {
  summary: 'Create a scoped API key',
  description: 'Requires api-keys:manage, the current password, and one-time MFA step-up. The bearer secret is returned only at creation.',
}, {
  body: { description: 'Key name, granted permission subset, expiration, and step-up credentials.', schema: apiKeyCreateRequestSchema },
  responses: [
    { status: 201, description: 'API key metadata and the one-time bearer secret.', schema: apiKeyCreatedResponseSchema },
    ...authErrorResponses([400, 401, 403, 409]),
  ],
});

describeAuthRoute('listApiKeys', {
  summary: 'List API keys',
  description: 'Returns a paginated list of key metadata without bearer secrets or hashes.',
}, {
  queries: apiKeyListQueryParameters,
  responses: [
    { status: 200, description: 'API key metadata and pagination.', schema: apiKeyListResponseSchema },
    ...authErrorResponses([400, 401, 403]),
  ],
});

describeAuthRoute('getApiKey', {
  summary: 'Get API key metadata',
  description: 'Returns key metadata without the bearer secret or hash.',
}, {
  parameter: {
    name: 'keyId',
    required: true,
    description: 'API key UUID.',
    schema: { type: 'string', format: 'uuid' },
  },
  responses: [
    { status: 200, description: 'API key metadata.', schema: apiKeyResponseSchema },
    ...authErrorResponses([400, 401, 403, 404]),
  ],
});

describeAuthRoute('revokeApiKey', {
  summary: 'Revoke an API key',
  description: 'Requires the current password and one-time MFA step-up. Repeating revocation remains successful and does not disclose the secret.',
}, {
  parameter: {
    name: 'keyId',
    required: true,
    description: 'API key UUID.',
    schema: { type: 'string', format: 'uuid' },
  },
  body: { description: 'Current password and one-time MFA code.', schema: apiKeyRevokeRequestSchema },
  responses: [
    { status: 200, description: 'Revocation result.', schema: apiKeyRevokedResponseSchema },
    ...authErrorResponses([400, 401, 403, 404]),
  ],
});

module.exports = { AuthController };
