'use strict';

const {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} = require('@nestjs/common');
const { createHash, randomBytes, randomUUID, scryptSync } = require('node:crypto');
const { ConfigService } = require('@nestjs/config');
const { TransactionService } = require('../../database/transaction.service');
const { hashPassword, verifyPassword } = require('./password-hasher');
const { AccessTokenService } = require('./access-token.service');
const {
  MfaService,
  hashRecoveryCode,
  verifyTotpCode,
} = require('./mfa.service');
const {
  createUserSchema,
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
  usersListSchema,
  updateUserSchema,
} = require('./auth.schemas');

const REFRESH_TOKEN_TTL_DAYS = 14;
const MFA_ENROLLMENT_TTL_MS = 5 * 60 * 1000;
const MFA_ENROLLMENT_SESSION_TTL_MS = 30 * 60 * 1000;
const MFA_RECOVERY_REQUEST_TTL_MS = 30 * 60 * 1000;
const PASSWORD_RECOVERY_TTL_MS = 15 * 60 * 1000;
const DUMMY_HASH = [
  'scrypt',
  '16384',
  '8',
  '1',
  Buffer.from('sigasp-dummy-salt').toString('base64url'),
  scryptSync('invalid-password-dummy', 'sigasp-dummy-salt', 64, {
    N: 16384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  }).toString('base64url'),
].join('$');

function hashRefreshSecret(secret) {
  return createHash('sha256').update(secret).digest('hex');
}

function hashPasswordRecoveryToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function hashApiKeyToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function makeApiKeyToken(tenantId, keyId, secret = randomBytes(32).toString('base64url')) {
  const token = `sgasp_${tenantId}.${keyId}.${secret}`;
  return { token, keyHash: hashApiKeyToken(token) };
}

function parseApiKeyToken(token) {
  if (typeof token !== 'string' || token.length > 256) return null;
  const [tenantPart, keyId, secret, ...extra] = token.split('.');
  if (extra.length || !tenantPart?.startsWith('sgasp_')) return null;
  const tenantId = tenantPart.slice('sgasp_'.length);
  if (!uuidSchema.safeParse(tenantId).success
    || !uuidSchema.safeParse(keyId).success
    || typeof secret !== 'string'
    || !/^[A-Za-z0-9_-]{43}$/.test(secret)) return null;
  return { tenantId, keyId, keyHash: hashApiKeyToken(token) };
}

function makeRefreshToken(tenantId, sessionId, secret = randomBytes(32).toString('base64url')) {
  return {
    token: `${tenantId}.${sessionId}.${secret}`,
    tokenHash: hashRefreshSecret(secret),
  };
}

function parseRefreshToken(token) {
  if (typeof token !== 'string' || token.length > 256) return null;
  const [tenantId, sessionId, secret, ...extra] = token.split('.');
  if (extra.length || !uuidSchema.safeParse(tenantId).success
    || !uuidSchema.safeParse(sessionId).success
    || typeof secret !== 'string'
    || !/^[A-Za-z0-9_-]{43}$/.test(secret)) return null;
  return { tenantId, sessionId, secret, tokenHash: hashRefreshSecret(secret) };
}

function publicUser(user) {
  return {
    id: user.id,
    tenantId: user.tenant_id,
    email: user.email,
    displayName: user.display_name,
    roles: user.roles,
    permissions: user.permissions,
  };
}

class AuthService {
  constructor(authRepository, transactionService, accessTokenService, configService, mfaService) {
    this.authRepository = authRepository;
    this.transactionService = transactionService;
    this.accessTokenService = accessTokenService;
    this.mfaService = mfaService;
    this.refreshTtlDays = Number(configService.get('AUTH_REFRESH_TTL_DAYS') || REFRESH_TOKEN_TTL_DAYS);
  }

  async consumeMfaCode(user, code, factor, trx) {
    const recoveryCodeHash = hashRecoveryCode(code);
    if (recoveryCodeHash) {
      const consumed = await this.authRepository.consumeRecoveryCode(
        user.tenant_id,
        user.id,
        recoveryCodeHash,
        trx,
      );
      if (consumed) return;
    }

    const lastUsedStep = factor.last_used_step === null
      ? -1
      : Number(factor.last_used_step);
    const step = verifyTotpCode(
      this.mfaService.decryptSecret(factor),
      code,
      Date.now(),
      lastUsedStep,
    );
    if (step !== null) {
      await this.authRepository.updateMfaStep(user.tenant_id, user.id, step, trx);
      return;
    }

    throw new UnauthorizedException({ code: 'INVALID_MFA_CODE' });
  }

  async login(payload) {
    const input = loginSchema.parse(payload);
    const user = await this.authRepository.findUserForLogin(input.tenantCode, input.email);
    const passwordMatches = await verifyPassword(
      input.password,
      user ? user.password_hash : DUMMY_HASH,
    );
    if (!user || !passwordMatches) {
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS' });
    }

    const sessionId = randomUUID();
    const refreshId = randomUUID();
    const refresh = makeRefreshToken(user.tenant_id, sessionId);
    const session = await this.transactionService.runForTenant(user.tenant_id, async (trx) => {
      const factor = await this.authRepository.lockMfaFactor(user.tenant_id, user.id, trx);
      const currentUser = await this.authRepository.attachAuthorization(user, trx);
      if (factor?.enabled_at) {
        if (!input.mfaCode) {
          throw new UnauthorizedException({ code: 'MFA_REQUIRED' });
        }
        await this.consumeMfaCode(currentUser, input.mfaCode, factor, trx);
      }

      const sessionExpiresAt = new Date(Date.now() + (
        currentUser.mfaEnrollmentRequired
          ? MFA_ENROLLMENT_SESSION_TTL_MS
          : this.refreshTtlDays * 86400000
      ));
      const created = await this.authRepository.createSession(
        currentUser.tenant_id,
        currentUser.id,
        sessionId,
        refreshId,
        refresh.tokenHash,
        sessionExpiresAt,
        sessionExpiresAt,
        currentUser.password_hash,
        trx,
      );
      return created ? { user: currentUser, sessionExpiresAt } : null;
    });
    if (!session) {
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS' });
    }

    return {
      ...this.accessTokenService.sign(session.user, sessionId),
      refreshToken: refresh.token,
      refreshExpiresAt: session.sessionExpiresAt.toISOString(),
      mfaEnrollmentRequired: session.user.mfaEnrollmentRequired,
      user: publicUser(session.user),
    };
  }

  async refresh(payload) {
    const input = refreshSchema.parse(payload);
    const parsed = parseRefreshToken(input.refreshToken);
    if (!parsed) throw new UnauthorizedException({ code: 'INVALID_REFRESH_TOKEN' });

    const now = new Date();
    const replacement = makeRefreshToken(parsed.tenantId, parsed.sessionId);
    const rotated = await this.authRepository.rotateRefreshToken(
      parsed.tenantId,
      parsed.sessionId,
      parsed.tokenHash,
      { id: randomUUID(), tokenHash: replacement.tokenHash },
      now,
    );
    if (rotated.status !== 'rotated') {
      throw new UnauthorizedException({
        code: rotated.status === 'reused' ? 'REFRESH_TOKEN_REUSED' : 'INVALID_REFRESH_TOKEN',
      });
    }

    return {
      ...this.accessTokenService.sign(rotated.user, rotated.sessionId),
      refreshToken: replacement.token,
      refreshExpiresAt: new Date(rotated.sessionExpiresAt).toISOString(),
      mfaEnrollmentRequired: rotated.user.mfaEnrollmentRequired,
      user: publicUser(rotated.user),
    };
  }

  async logout(payload) {
    const input = logoutSchema.safeParse(payload || {});
    if (!input.success) return { loggedOut: false };
    const parsed = parseRefreshToken(input.data.refreshToken);
    if (!parsed) return { loggedOut: false };
    const loggedOut = await this.authRepository.revokeRefreshToken(
      parsed.tenantId,
      parsed.sessionId,
      parsed.tokenHash,
      new Date(),
    );
    return { loggedOut };
  }

  async authenticate(token) {
    const apiKey = parseApiKeyToken(token);
    if (apiKey) {
      const user = await this.authRepository.authenticateApiKey(apiKey);
      if (!user) throw new UnauthorizedException({ code: 'INVALID_ACCESS_TOKEN' });
      return {
        ...publicUser(user),
        sub: user.id,
        tenantId: user.tenant_id,
        mfaEnrollmentRequired: false,
        apiKeyId: user.apiKeyId,
        authenticationMethod: user.authenticationMethod,
      };
    }

    const claims = this.accessTokenService.verify(token);
    if (!claims) throw new UnauthorizedException({ code: 'INVALID_ACCESS_TOKEN' });
    const user = await this.authRepository.loadPrincipal(claims);
    if (!user) throw new UnauthorizedException({ code: 'SESSION_REVOKED' });
    return {
      ...publicUser(user),
      sub: user.id,
      tenantId: user.tenant_id,
      mfaEnrollmentRequired: user.mfaEnrollmentRequired,
    };
  }

  async createUser(actor, payload) {
    const input = createUserSchema.parse(payload);
    const passwordHash = await hashPassword(input.password);
    try {
      return await this.authRepository.createUser(actor.tenantId, actor.id, {
        ...input,
        passwordHash,
      });
    } catch (error) {
      if (error.code === '23505') {
        throw new ConflictException({ code: 'USER_EMAIL_ALREADY_EXISTS' });
      }
      throw error;
    }
  }

  async listUsers(actor, query) {
    const input = usersListSchema.parse(query || {});
    return this.transactionService.runForTenant(
      actor.tenantId,
      (trx) => this.authRepository.listUsers(actor.tenantId, input, trx),
      { isolationLevel: 'repeatable read', readOnly: true },
    );
  }

  async updateUser(actor, userId, payload) {
    const input = updateUserSchema.parse(payload);
    if (input.isActive === false && userId === actor.id) {
      throw new ForbiddenException({ code: 'USER_CANNOT_DEACTIVATE_SELF' });
    }
    const result = await this.transactionService.runForTenant(actor.tenantId, (trx) => (
      this.authRepository.updateUser(actor.tenantId, actor.id, userId, input, trx)
    ));
    if (result === 'not_found') throw new NotFoundException({ code: 'USER_NOT_FOUND' });
    if (result === 'version_conflict') throw new ConflictException({ code: 'USER_VERSION_CONFLICT' });
    if (result === 'last_active_admin') throw new ConflictException({ code: 'LAST_ACTIVE_ADMIN_REQUIRED' });
    if (result === 'no_change') {
      return this.transactionService.runForTenant(actor.tenantId, (trx) => (
        this.authRepository.getUserForDirectory(actor.tenantId, userId, trx)
      ), { isolationLevel: 'repeatable read', readOnly: true });
    }
    return result;
  }

  async verifyCurrentPassword(actor, password) {
    const passwordHash = await this.authRepository.getPasswordHash(actor.tenantId, actor.id);
    if (!passwordHash || !(await verifyPassword(password, passwordHash))) {
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS' });
    }
    return passwordHash;
  }

  async createApiKey(actor, payload) {
    const input = apiKeyCreateSchema.parse(payload);
    if (input.permissions.some((permission) => (
      permission.startsWith('auth:')
      || permission.startsWith('users:')
      || permission.startsWith('api-keys:')
      || permission === 'offline:devices:manage'
    ))) {
      throw new BadRequestException({ code: 'INVALID_API_KEY_SCOPE' });
    }
    if (input.permissions.some((permission) => !actor.permissions.includes(permission))) {
      throw new ForbiddenException({ code: 'API_KEY_SCOPE_NOT_GRANTED' });
    }

    const expectedPasswordHash = await this.verifyCurrentPassword(
      actor,
      input.currentPassword,
    );
    const id = randomUUID();
    const { token, keyHash } = makeApiKeyToken(actor.tenantId, id);
    const expiresAt = new Date(Date.now() + input.expiresInDays * 86400000);
    const result = await this.transactionService.runForTenant(actor.tenantId, async (trx) => {
      const manager = await this.authRepository.loadApiKeyManager(
        actor.tenantId,
        actor.id,
        expectedPasswordHash,
        trx,
      );
      if (typeof manager === 'string') return manager;
      if (input.permissions.some((permission) => (
        !manager.principal.permissions.includes(permission)
      ))) return 'scope_not_granted';

      await this.consumeMfaCode(
        manager.principal,
        input.mfaCode,
        manager.factor,
        trx,
      );
      return this.authRepository.createApiKey(
        actor.tenantId,
        actor.id,
        { ...input, id, keyHash, expiresAt },
        manager.principal,
        trx,
      );
    });
    if (result === 'mfa_required') throw new ForbiddenException({ code: 'MFA_REQUIRED' });
    if (result === 'invalid_password') {
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS' });
    }
    if (result === 'not_authorized') {
      throw new ForbiddenException({ code: 'INSUFFICIENT_PERMISSION' });
    }
    if (result === 'scope_not_granted') {
      throw new ForbiddenException({ code: 'API_KEY_SCOPE_NOT_GRANTED' });
    }
    if (!result) throw new ConflictException({ code: 'API_KEY_CREATION_FAILED' });

    return {
      id,
      name: input.name,
      permissions: input.permissions,
      expiresAt: expiresAt.toISOString(),
      apiKey: token,
    };
  }

  async listApiKeys(actor, query) {
    const { page, limit } = apiKeysListSchema.parse(query || {});
    return this.transactionService.runForTenant(
      actor.tenantId,
      (trx) => this.authRepository.listApiKeys(actor.tenantId, page, limit, trx),
    );
  }

  async getApiKey(actor, keyId) {
    const id = uuidSchema.parse(keyId);
    const key = await this.transactionService.runForTenant(
      actor.tenantId,
      (trx) => this.authRepository.getApiKey(actor.tenantId, id, trx),
    );
    if (!key) throw new NotFoundException({ code: 'API_KEY_NOT_FOUND' });
    return key;
  }

  async revokeApiKey(actor, keyId, payload) {
    const id = uuidSchema.parse(keyId);
    const input = apiKeyRevokeSchema.parse(payload);
    const expectedPasswordHash = await this.verifyCurrentPassword(
      actor,
      input.currentPassword,
    );
    const result = await this.transactionService.runForTenant(actor.tenantId, async (trx) => {
      const manager = await this.authRepository.loadApiKeyManager(
        actor.tenantId,
        actor.id,
        expectedPasswordHash,
        trx,
      );
      if (typeof manager === 'string') return manager;

      const key = await this.authRepository.lockApiKeyForRevocation(
        actor.tenantId,
        id,
        trx,
      );
      if (!key) return null;
      if (key.revoked_at) return { id: key.id, alreadyRevoked: true };

      await this.consumeMfaCode(
        manager.principal,
        input.mfaCode,
        manager.factor,
        trx,
      );
      return this.authRepository.revokeApiKey(actor.tenantId, actor.id, id, trx);
    });
    if (result === 'mfa_required') throw new ForbiddenException({ code: 'MFA_REQUIRED' });
    if (result === 'invalid_password') {
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS' });
    }
    if (result === 'not_authorized') {
      throw new ForbiddenException({ code: 'INSUFFICIENT_PERMISSION' });
    }
    if (!result) throw new NotFoundException({ code: 'API_KEY_NOT_FOUND' });
    return { revoked: true };
  }

  async startMfaEnrollment(actor, payload) {
    const input = mfaEnrollmentSchema.parse(payload);
    await this.verifyCurrentPassword(actor, input.password);

    const secret = this.mfaService.generateSecret();
    const expiresAt = new Date(Date.now() + MFA_ENROLLMENT_TTL_MS);
    const started = await this.transactionService.runForTenant(actor.tenantId, (trx) => (
      this.authRepository.startMfaEnrollment(
        actor.tenantId,
        actor.id,
        this.mfaService.encryptSecret(secret),
        expiresAt,
        trx,
      )
    ));
    if (!started) throw new ConflictException({ code: 'MFA_ALREADY_ENABLED' });

    return {
      secret,
      provisioningUri: this.mfaService.getProvisioningUri(actor.email, secret),
      enrollmentExpiresAt: expiresAt.toISOString(),
    };
  }

  async enableMfa(actor, payload) {
    const { code } = mfaVerificationSchema.parse(payload);
    const recoveryCodes = this.mfaService.createRecoveryCodes();
    const now = Date.now();

    await this.transactionService.runForTenant(actor.tenantId, async (trx) => {
      const factor = await this.authRepository.lockMfaFactor(actor.tenantId, actor.id, trx);
      if (!factor || factor.enabled_at
        || !factor.enrollment_expires_at
        || new Date(factor.enrollment_expires_at).getTime() <= now) {
        throw new ConflictException({ code: 'MFA_ENROLLMENT_EXPIRED' });
      }

      const step = verifyTotpCode(
        this.mfaService.decryptSecret(factor),
        code,
        now,
      );
      if (step === null) {
        throw new UnauthorizedException({ code: 'INVALID_MFA_CODE' });
      }

      await this.authRepository.enableMfa(
        actor.tenantId,
        actor.id,
        step,
        recoveryCodes.hashes,
        trx,
      );
    });

    return { enabled: true, recoveryCodes: recoveryCodes.codes };
  }

  async disableMfa(actor, payload) {
    const input = mfaDisableSchema.parse(payload);
    await this.verifyCurrentPassword(actor, input.password);

    await this.transactionService.runForTenant(actor.tenantId, async (trx) => {
      const factor = await this.authRepository.lockMfaFactor(actor.tenantId, actor.id, trx);
      if (!factor?.enabled_at) {
        throw new ConflictException({ code: 'MFA_NOT_ENABLED' });
      }
      await this.consumeMfaCode(
        { id: actor.id, tenant_id: actor.tenantId },
        input.code,
        factor,
        trx,
      );
      await this.authRepository.disableMfa(actor.tenantId, actor.id, trx);
    });

    return { disabled: true, sessionsRevoked: true };
  }

  async requestUserMfaRecovery(actor, userId, payload) {
    const targetUserId = uuidSchema.parse(userId);
    const input = mfaRecoveryRequestSchema.parse(payload);
    if (targetUserId === actor.id) throw new ForbiddenException();
    const expectedPasswordHash = await this.verifyCurrentPassword(
      actor,
      input.currentPassword,
    );
    const requestId = randomUUID();
    const expiresAt = new Date(Date.now() + MFA_RECOVERY_REQUEST_TTL_MS);

    const result = await this.transactionService.runForTenant(actor.tenantId, async (trx) => {
      const request = await this.authRepository.createMfaRecoveryRequest(
        actor.tenantId,
        actor.id,
        targetUserId,
        expectedPasswordHash,
        input,
        requestId,
        expiresAt,
        trx,
      );
      if (typeof request === 'string' || !request) return request;
      await this.consumeMfaCode(
        request.principal,
        input.mfaCode,
        request.factor,
        trx,
      );
      await this.authRepository.insertMfaRecoveryRequest(
        actor.tenantId,
        actor.id,
        targetUserId,
        input.caseReference,
        request.requestId,
        request.expiresAt,
        trx,
      );
      return request;
    });

    if (result === 'actor_mfa_required') throw new ForbiddenException({ code: 'MFA_REQUIRED' });
    if (result === 'invalid_password') {
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS' });
    }
    if (result === 'not_authorized') {
      throw new ForbiddenException({ code: 'INSUFFICIENT_PERMISSION' });
    }
    if (result === 'self_recovery') throw new ForbiddenException();
    if (result === 'mfa_not_enabled') {
      throw new ConflictException({ code: 'MFA_NOT_ENABLED' });
    }
    if (result === 'mfa_not_required') {
      throw new ConflictException({ code: 'MFA_RECOVERY_NOT_APPLICABLE' });
    }
    if (result === 'request_pending') {
      throw new ConflictException({ code: 'MFA_RECOVERY_REQUEST_PENDING' });
    }
    if (!result) throw new NotFoundException({ code: 'USER_NOT_FOUND' });

    return {
      requestId,
      approvalRequired: true,
      expiresAt: expiresAt.toISOString(),
    };
  }

  async listMfaRecoveryRequests(actor) {
    return this.transactionService.runForTenant(
      actor.tenantId,
      (trx) => this.authRepository.listMfaRecoveryRequests(
        actor.tenantId,
        actor.id,
        trx,
      ),
    );
  }

  async approveMfaRecoveryRequest(actor, requestId, payload) {
    const id = uuidSchema.parse(requestId);
    const input = mfaRecoveryApprovalSchema.parse(payload);
    const expectedPasswordHash = await this.verifyCurrentPassword(
      actor,
      input.currentPassword,
    );
    const result = await this.transactionService.runForTenant(actor.tenantId, async (trx) => {
      const approval = await this.authRepository.prepareMfaRecoveryApproval(
        actor.tenantId,
        actor.id,
        id,
        expectedPasswordHash,
        input.caseReference,
        trx,
      );
      if (typeof approval === 'string' || !approval) return approval;
      await this.consumeMfaCode(
        approval.principal,
        input.mfaCode,
        approval.factor,
        trx,
      );
      return this.authRepository.approveMfaRecoveryRequest(
        actor.tenantId,
        actor.id,
        approval.request,
        trx,
      );
    });

    if (result === 'actor_mfa_required') throw new ForbiddenException({ code: 'MFA_REQUIRED' });
    if (result === 'invalid_password') {
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS' });
    }
    if (result === 'not_authorized') {
      throw new ForbiddenException({ code: 'INSUFFICIENT_PERMISSION' });
    }
    if (result === 'self_approval') throw new ForbiddenException({ code: 'MFA_RECOVERY_SELF_APPROVAL' });
    if (result === 'mfa_recovery_not_applicable') {
      throw new ConflictException({ code: 'MFA_RECOVERY_NOT_APPLICABLE' });
    }
    if (result === 'case_reference_mismatch') {
      throw new ConflictException({ code: 'MFA_RECOVERY_CASE_REFERENCE_MISMATCH' });
    }
    if (result === 'request_expired') {
      throw new ConflictException({ code: 'MFA_RECOVERY_REQUEST_EXPIRED' });
    }
    if (result === 'request_not_pending') {
      throw new ConflictException({ code: 'MFA_RECOVERY_REQUEST_NOT_PENDING' });
    }
    if (!result) throw new NotFoundException({ code: 'MFA_RECOVERY_REQUEST_NOT_FOUND' });

    return { mfaReset: true, sessionsRevoked: true };
  }

  async getMfaPolicy(actor) {
    return {
      requiredRoles: await this.authRepository.getMfaPolicy(actor.tenantId),
    };
  }

  async updateMfaPolicy(actor, payload) {
    const { requiredRoles } = mfaPolicySchema.parse(payload);
    const updatedRoles = await this.transactionService.runForTenant(
      actor.tenantId,
      (trx) => this.authRepository.setMfaPolicy(
        actor.tenantId,
        actor.id,
        requiredRoles,
        trx,
      ),
    );
    return { requiredRoles: updatedRoles };
  }

  async issuePasswordRecovery(actor, payload) {
    const input = passwordRecoveryIssueSchema.parse(payload);
    await this.verifyCurrentPassword(actor, input.currentPassword);

    const recoveryToken = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + PASSWORD_RECOVERY_TTL_MS);
    const userId = await this.transactionService.runForTenant(
      actor.tenantId,
      (trx) => this.authRepository.issuePasswordRecovery(
        actor.tenantId,
        actor.id,
        input.email,
        hashPasswordRecoveryToken(recoveryToken),
        expiresAt,
        trx,
      ),
    );
    if (!userId) throw new NotFoundException({ code: 'USER_NOT_FOUND' });

    return { recoveryToken, expiresAt: expiresAt.toISOString() };
  }

  async completePasswordRecovery(payload) {
    const input = passwordRecoveryCompleteSchema.parse(payload);
    const recovered = await this.authRepository.completePasswordRecovery({
      tenantCode: input.tenantCode,
      email: input.email,
      tokenHash: hashPasswordRecoveryToken(input.recoveryToken),
      passwordHash: await hashPassword(input.password),
      now: new Date(),
    });
    if (!recovered) {
      throw new UnauthorizedException({ code: 'INVALID_PASSWORD_RECOVERY' });
    }

    return { recovered: true, sessionsRevoked: true };
  }
}

Inject('AUTH_REPOSITORY')(AuthService, undefined, 0);
Inject(TransactionService)(AuthService, undefined, 1);
Inject(AccessTokenService)(AuthService, undefined, 2);
Inject(ConfigService)(AuthService, undefined, 3);
Inject(MfaService)(AuthService, undefined, 4);
Injectable()(AuthService);

module.exports = {
  AuthService,
  hashApiKeyToken,
  hashRefreshSecret,
  hashPasswordRecoveryToken,
  makeApiKeyToken,
  makeRefreshToken,
  parseApiKeyToken,
  parseRefreshToken,
  publicUser,
};
