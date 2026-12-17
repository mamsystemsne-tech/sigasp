'use strict';

const { Inject, Injectable } = require('@nestjs/common');
const { KNEX } = require('../../database/database.constants');

class AuthRepository {
  constructor(db) {
    this.db = db;
  }

  async findUserForLogin(tenantCode, email) {
    return this.db.transaction(async (trx) => {
      const tenant = await trx('tenants')
        .select('id')
        .where({ code: tenantCode, is_active: true })
        .first();
      if (!tenant) return null;

      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenant.id]);
      const user = await trx('users')
        .where({ tenant_id: tenant.id, email, is_active: true })
        .first(['id', 'tenant_id', 'email', 'password_hash', 'display_name']);
      if (!user) return null;
      return this.attachAuthorization(user, trx);
    });
  }

  async attachAuthorization(user, trx) {
    const roles = await trx('user_roles')
      .where({ tenant_id: user.tenant_id, user_id: user.id })
      .orderBy('role_code')
      .pluck('role_code');
    const permissions = await trx('user_roles')
      .join('role_permissions', 'role_permissions.role_code', 'user_roles.role_code')
      .where({ 'user_roles.tenant_id': user.tenant_id, 'user_roles.user_id': user.id })
      .distinct('role_permissions.permission_code')
      .orderBy('role_permissions.permission_code')
      .pluck('role_permissions.permission_code');
    const policy = await trx('auth_mfa_policies')
      .where({ tenant_id: user.tenant_id })
      .first('required_roles');
    const factor = await trx('auth_mfa')
      .where({ tenant_id: user.tenant_id, user_id: user.id })
      .first('enabled_at');

    const requiredRoles = policy?.required_roles || [];
    const mfaEnabled = Boolean(factor?.enabled_at);
    const mfaRequired = roles.some((role) => requiredRoles.includes(role));
    return {
      ...user,
      roles,
      permissions,
      mfaEnabled,
      mfaRequired,
      mfaEnrollmentRequired: mfaRequired && !mfaEnabled,
    };
  }

  async getMfaPolicy(tenantId) {
    return this.db.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      const policy = await trx('auth_mfa_policies')
        .where({ tenant_id: tenantId })
        .first('required_roles');
      return policy?.required_roles || [];
    });
  }

  async setMfaPolicy(tenantId, actorId, requiredRoles, trx) {
    const [policy] = await trx('auth_mfa_policies')
      .insert({
        tenant_id: tenantId,
        required_roles: requiredRoles,
        updated_at: trx.fn.now(),
      })
      .onConflict('tenant_id')
      .merge({
        required_roles: requiredRoles,
        updated_at: trx.fn.now(),
      })
      .returning('required_roles');

    await trx('audit_logs').insert({
      tenant_id: tenantId,
      actor_user_id: actorId,
      action: 'auth.mfa.policy.updated',
      entity_type: 'auth_mfa_policy',
      entity_id: tenantId,
      metadata: JSON.stringify({ requiredRoles: policy.required_roles }),
    });

    return policy.required_roles;
  }

  async createSession(
    tenantId,
    userId,
    sessionId,
    refreshId,
    tokenHash,
    expiresAt,
    refreshExpiresAt,
    expectedPasswordHash,
    trx,
  ) {
    const user = await trx('users')
      .where({ tenant_id: tenantId, id: userId, is_active: true })
      .forShare()
      .first('password_hash');
    if (!user || user.password_hash !== expectedPasswordHash) return false;

    await trx('auth_sessions').insert({
      id: sessionId,
      tenant_id: tenantId,
      user_id: userId,
      expires_at: expiresAt,
    });
    await trx('refresh_tokens').insert({
      id: refreshId,
      tenant_id: tenantId,
      session_id: sessionId,
      token_hash: tokenHash,
      expires_at: refreshExpiresAt,
    });
    await trx('audit_logs').insert({
      tenant_id: tenantId,
      actor_user_id: userId,
      action: 'auth.session.created',
      entity_type: 'auth_session',
      entity_id: sessionId,
      metadata: JSON.stringify({}),
    });
    return true;
  }

  async getPasswordHash(tenantId, userId) {
    return this.db.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      const user = await trx('users')
        .where({ tenant_id: tenantId, id: userId, is_active: true })
        .first('password_hash');
      return user ? user.password_hash : null;
    });
  }

  async loadApiKeyManager(tenantId, userId, expectedPasswordHash, trx) {
    const factor = await trx('auth_mfa')
      .where({ tenant_id: tenantId, user_id: userId })
      .forUpdate()
      .first();
    if (!factor?.enabled_at) return 'mfa_required';

    const user = await trx('users')
      .where({ tenant_id: tenantId, id: userId, is_active: true })
      .forShare()
      .first(['id', 'tenant_id', 'email', 'display_name', 'password_hash']);
    if (!user || user.password_hash !== expectedPasswordHash) return 'invalid_password';

    const principal = await this.attachAuthorization(user, trx);
    if (!principal.permissions.includes('api-keys:manage')) return 'not_authorized';
    return { principal, factor };
  }

  async createApiKey(tenantId, actorId, input, principal, trx) {
    if (input.permissions.some((permission) => !principal.permissions.includes(permission))) {
      return 'scope_not_granted';
    }

    await trx('api_keys').insert({
      tenant_id: tenantId,
      id: input.id,
      user_id: actorId,
      name: input.name,
      key_hash: input.keyHash,
      permissions: input.permissions,
      expires_at: input.expiresAt,
    });
    await trx('audit_logs').insert({
      tenant_id: tenantId,
      actor_user_id: actorId,
      action: 'auth.api_key.created',
      entity_type: 'api_key',
      entity_id: input.id,
      metadata: JSON.stringify({
        name: input.name,
        permissions: input.permissions,
        expiresAt: input.expiresAt.toISOString(),
      }),
    });
    return { id: input.id };
  }

  async listApiKeys(tenantId, page, limit, trx) {
    const countResult = await trx('api_keys')
      .where({ tenant_id: tenantId })
      .count({ total: 'id' })
      .first();
    const data = await trx('api_keys')
      .where({ tenant_id: tenantId })
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .limit(limit)
      .offset((page - 1) * limit)
      .select([
        'id',
        'name',
        'permissions',
        'created_at',
        'expires_at',
        'last_used_at',
        'revoked_at',
      ]);
    const total = Number(countResult.total);
    return {
      data,
      pagination: {
        page,
        limit,
        total,
        pages: total ? Math.ceil(total / limit) : 0,
      },
    };
  }

  async getApiKey(tenantId, keyId, trx) {
    const key = await trx('api_keys')
      .where({ tenant_id: tenantId, id: keyId })
      .first([
        'id',
        'name',
        'permissions',
        'created_at',
        'expires_at',
        'last_used_at',
        'revoked_at',
      ]);
    return key || null;
  }

  async lockApiKeyForRevocation(tenantId, keyId, trx) {
    const key = await trx('api_keys')
      .where({ tenant_id: tenantId, id: keyId })
      .forUpdate()
      .first(['id', 'revoked_at']);
    return key || null;
  }

  async revokeApiKey(tenantId, actorId, keyId, trx) {
    const [revoked] = await trx('api_keys')
      .where({ tenant_id: tenantId, id: keyId })
      .whereNull('revoked_at')
      .update({ revoked_at: trx.fn.now() })
      .returning('id');
    if (!revoked) return null;

    await trx('audit_logs').insert({
      tenant_id: tenantId,
      actor_user_id: actorId,
      action: 'auth.api_key.revoked',
      entity_type: 'api_key',
      entity_id: keyId,
      metadata: JSON.stringify({}),
    });
    return { id: revoked.id, alreadyRevoked: false };
  }

  async lockMfaFactor(tenantId, userId, trx) {
    return trx('auth_mfa')
      .where({ tenant_id: tenantId, user_id: userId })
      .forUpdate()
      .first();
  }

  async startMfaEnrollment(tenantId, userId, encryptedSecret, expiresAt, trx) {
    const existing = await this.lockMfaFactor(tenantId, userId, trx);
    if (existing?.enabled_at) return false;

    const factor = {
      tenant_id: tenantId,
      user_id: userId,
      secret_ciphertext: encryptedSecret.secretCiphertext,
      secret_iv: encryptedSecret.secretIv,
      secret_tag: encryptedSecret.secretTag,
      enrollment_expires_at: expiresAt,
      enabled_at: null,
      last_used_step: null,
    };
    if (existing) {
      await trx('auth_mfa').where({ tenant_id: tenantId, user_id: userId }).update(factor);
    } else {
      await trx('auth_mfa').insert(factor);
    }

    await trx('audit_logs').insert({
      tenant_id: tenantId,
      actor_user_id: userId,
      action: 'auth.mfa.enrollment.started',
      entity_type: 'user',
      entity_id: userId,
      metadata: JSON.stringify({}),
    });
    return true;
  }

  async enableMfa(tenantId, userId, step, recoveryCodeHashes, trx) {
    await trx('auth_mfa')
      .where({ tenant_id: tenantId, user_id: userId })
      .update({
        enabled_at: trx.fn.now(),
        enrollment_expires_at: null,
        last_used_step: step,
      });
    await trx('auth_mfa_recovery_codes').insert(recoveryCodeHashes.map((codeHash) => ({
      tenant_id: tenantId,
      user_id: userId,
      code_hash: codeHash,
    })));
    await trx('audit_logs').insert({
      tenant_id: tenantId,
      actor_user_id: userId,
      action: 'auth.mfa.enabled',
      entity_type: 'user',
      entity_id: userId,
      metadata: JSON.stringify({ recoveryCodeCount: recoveryCodeHashes.length }),
    });
  }

  async updateMfaStep(tenantId, userId, step, trx) {
    await trx('auth_mfa')
      .where({ tenant_id: tenantId, user_id: userId })
      .update({ last_used_step: step });
  }

  async consumeRecoveryCode(tenantId, userId, codeHash, trx) {
    const [consumed] = await trx('auth_mfa_recovery_codes')
      .where({ tenant_id: tenantId, user_id: userId, code_hash: codeHash })
      .whereNull('used_at')
      .update({ used_at: trx.fn.now() })
      .returning('code_hash');
    if (!consumed) return false;

    await trx('audit_logs').insert({
      tenant_id: tenantId,
      actor_user_id: userId,
      action: 'auth.mfa.recovery_code.used',
      entity_type: 'user',
      entity_id: userId,
      metadata: JSON.stringify({}),
    });
    return true;
  }

  async disableMfa(tenantId, userId, trx) {
    await this.clearMfaState(tenantId, userId, userId, 'auth.mfa.disabled', {
      sessionsRevoked: true,
    }, trx);
  }

  async loadMfaRecoveryAdmin(tenantId, userId, expectedPasswordHash, trx) {
    const factor = await this.lockMfaFactor(tenantId, userId, trx);
    if (!factor?.enabled_at) return 'actor_mfa_required';

    const user = await trx('users')
      .where({ tenant_id: tenantId, id: userId, is_active: true })
      .forShare()
      .first(['id', 'tenant_id', 'email', 'display_name', 'password_hash']);
    if (!user || user.password_hash !== expectedPasswordHash) return 'invalid_password';

    const principal = await this.attachAuthorization(user, trx);
    if (!principal.permissions.includes('users:mfa:recover')) return 'not_authorized';
    return { principal, factor };
  }

  async createMfaRecoveryRequest(
    tenantId,
    actorId,
    targetUserId,
    expectedPasswordHash,
    input,
    requestId,
    expiresAt,
    trx,
  ) {
    const admin = await this.loadMfaRecoveryAdmin(
      tenantId,
      actorId,
      expectedPasswordHash,
      trx,
    );
    if (typeof admin === 'string') return admin;
    if (targetUserId === actorId) return 'self_recovery';

    const target = await trx('users')
      .where({ tenant_id: tenantId, id: targetUserId, is_active: true })
      .forUpdate()
      .first('id');
    if (!target) return null;
    const targetFactor = await this.lockMfaFactor(tenantId, targetUserId, trx);
    if (!targetFactor?.enabled_at) return 'mfa_not_enabled';

    const policy = await trx('auth_mfa_policies')
      .where({ tenant_id: tenantId })
      .forShare()
      .first('required_roles');
    const roles = await trx('user_roles')
      .where({ tenant_id: tenantId, user_id: targetUserId })
      .pluck('role_code');
    if (!policy || !roles.some((role) => policy.required_roles.includes(role))) {
      return 'mfa_not_required';
    }

    const pending = await trx('auth_mfa_recovery_requests')
      .where({
        tenant_id: tenantId,
        target_user_id: targetUserId,
        status: 'pending',
      })
      .where('expires_at', '>', trx.fn.now())
      .first('id');
    if (pending) return 'request_pending';

    return {
      principal: admin.principal,
      factor: admin.factor,
      targetFactor,
      requestId,
      expiresAt,
    };
  }

  async insertMfaRecoveryRequest(
    tenantId,
    actorId,
    targetUserId,
    caseReference,
    requestId,
    expiresAt,
    trx,
  ) {
    await trx('auth_mfa_recovery_requests').insert({
      tenant_id: tenantId,
      id: requestId,
      target_user_id: targetUserId,
      requested_by_user_id: actorId,
      case_reference: caseReference,
      expires_at: expiresAt,
    });
    await trx('audit_logs').insert({
      tenant_id: tenantId,
      actor_user_id: actorId,
      action: 'auth.mfa.recovery.requested',
      entity_type: 'user',
      entity_id: targetUserId,
      metadata: JSON.stringify({ caseReference, requestId, expiresAt: expiresAt.toISOString() }),
    });
  }

  async listMfaRecoveryRequests(tenantId, actorId, trx) {
    return trx('auth_mfa_recovery_requests as requests')
      .join('users as targets', function joinTarget() {
        this.on('targets.tenant_id', '=', 'requests.tenant_id')
          .andOn('targets.id', '=', 'requests.target_user_id');
      })
      .join('users as requesters', function joinRequester() {
        this.on('requesters.tenant_id', '=', 'requests.tenant_id')
          .andOn('requesters.id', '=', 'requests.requested_by_user_id');
      })
      .where('requests.tenant_id', tenantId)
      .where('requests.status', 'pending')
      .where('requests.expires_at', '>', trx.fn.now())
      .whereNot('requests.requested_by_user_id', actorId)
      .orderBy('requests.created_at')
      .limit(100)
      .select([
        'requests.id',
        'requests.target_user_id',
        'targets.display_name as target_display_name',
        'requests.requested_by_user_id',
        'requesters.display_name as requested_by_display_name',
        'requests.case_reference',
        'requests.created_at',
        'requests.expires_at',
      ]);
  }

  async prepareMfaRecoveryApproval(
    tenantId,
    actorId,
    requestId,
    expectedPasswordHash,
    caseReference,
    trx,
  ) {
    const admin = await this.loadMfaRecoveryAdmin(
      tenantId,
      actorId,
      expectedPasswordHash,
      trx,
    );
    if (typeof admin === 'string') return admin;

    const recoveryRequest = await trx('auth_mfa_recovery_requests')
      .where({ tenant_id: tenantId, id: requestId })
      .forUpdate()
      .first();
    if (!recoveryRequest) return null;
    if (recoveryRequest.requested_by_user_id === actorId) return 'self_approval';
    if (recoveryRequest.status !== 'pending') return 'request_not_pending';
    if (recoveryRequest.case_reference !== caseReference) return 'case_reference_mismatch';
    if (new Date(recoveryRequest.expires_at).getTime() <= Date.now()) {
      await trx('auth_mfa_recovery_requests')
        .where({ tenant_id: tenantId, id: requestId, status: 'pending' })
        .update({ status: 'expired' });
      await trx('audit_logs').insert({
        tenant_id: tenantId,
        actor_user_id: actorId,
        action: 'auth.mfa.recovery.expired',
        entity_type: 'user',
        entity_id: recoveryRequest.target_user_id,
        metadata: JSON.stringify({ requestId }),
      });
      return 'request_expired';
    }

    const target = await trx('users')
      .where({
        tenant_id: tenantId,
        id: recoveryRequest.target_user_id,
        is_active: true,
      })
      .forUpdate()
      .first('id');
    if (!target) return 'mfa_recovery_not_applicable';
    const targetFactor = await this.lockMfaFactor(
      tenantId,
      recoveryRequest.target_user_id,
      trx,
    );
    if (!targetFactor?.enabled_at) return 'mfa_recovery_not_applicable';

    const policy = await trx('auth_mfa_policies')
      .where({ tenant_id: tenantId })
      .forShare()
      .first('required_roles');
    const roles = await trx('user_roles')
      .where({ tenant_id: tenantId, user_id: recoveryRequest.target_user_id })
      .pluck('role_code');
    if (!policy || !roles.some((role) => policy.required_roles.includes(role))) {
      return 'mfa_recovery_not_applicable';
    }

    return {
      principal: admin.principal,
      factor: admin.factor,
      request: recoveryRequest,
      targetFactor,
    };
  }

  async approveMfaRecoveryRequest(tenantId, actorId, request, trx) {
    await this.clearMfaState(tenantId, request.target_user_id, actorId, 'auth.mfa.recovered', {
      caseReference: request.case_reference,
      requestId: request.id,
      requestedByUserId: request.requested_by_user_id,
      approvedByUserId: actorId,
      sessionsRevoked: true,
    }, trx);
    await trx('auth_mfa_recovery_requests')
      .where({ tenant_id: tenantId, id: request.id, status: 'pending' })
      .update({
        status: 'approved',
        approved_by_user_id: actorId,
        approved_at: trx.fn.now(),
      });
    await trx('audit_logs').insert({
      tenant_id: tenantId,
      actor_user_id: actorId,
      action: 'auth.mfa.recovery.approved',
      entity_type: 'user',
      entity_id: request.target_user_id,
      metadata: JSON.stringify({
        requestId: request.id,
        requestedByUserId: request.requested_by_user_id,
        caseReference: request.case_reference,
      }),
    });
    return request.target_user_id;
  }

  async clearMfaState(tenantId, userId, actorId, action, metadata, trx) {
    await trx('auth_mfa_recovery_codes')
      .where({ tenant_id: tenantId, user_id: userId })
      .del();
    const sessionIds = trx('auth_sessions')
      .select('id')
      .where({ tenant_id: tenantId, user_id: userId });
    await trx('refresh_tokens')
      .where({ tenant_id: tenantId })
      .whereIn('session_id', sessionIds)
      .whereNull('revoked_at')
      .update({ revoked_at: trx.fn.now() });
    await trx('auth_sessions')
      .where({ tenant_id: tenantId, user_id: userId })
      .whereNull('revoked_at')
      .update({ revoked_at: trx.fn.now() });
    await trx('api_keys')
      .where({ tenant_id: tenantId, user_id: userId })
      .whereNull('revoked_at')
      .update({ revoked_at: trx.fn.now() });
    await trx('auth_mfa')
      .where({ tenant_id: tenantId, user_id: userId })
      .del();
    await trx('audit_logs').insert({
      tenant_id: tenantId,
      actor_user_id: actorId,
      action,
      entity_type: 'user',
      entity_id: userId,
      metadata: JSON.stringify(metadata),
    });
  }

  async issuePasswordRecovery(tenantId, actorId, email, tokenHash, expiresAt, trx) {
    const user = await trx('users')
      .where({ tenant_id: tenantId, email, is_active: true })
      .forUpdate()
      .first('id');
    if (!user) return null;

    await trx('auth_password_recovery_tokens')
      .where({ tenant_id: tenantId, user_id: user.id })
      .del();
    await trx('auth_password_recovery_tokens').insert({
      tenant_id: tenantId,
      user_id: user.id,
      token_hash: tokenHash,
      expires_at: expiresAt,
    });
    await trx('audit_logs').insert({
      tenant_id: tenantId,
      actor_user_id: actorId,
      action: 'auth.password.recovery.issued',
      entity_type: 'user',
      entity_id: user.id,
      metadata: JSON.stringify({ expiresAt: expiresAt.toISOString() }),
    });
    return user.id;
  }

  async completePasswordRecovery(input) {
    return this.db.transaction(async (trx) => {
      const tenant = await trx('tenants')
        .select('id')
        .where({ code: input.tenantCode, is_active: true })
        .first();
      if (!tenant) return false;

      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenant.id]);
      const user = await trx('users')
        .where({ tenant_id: tenant.id, email: input.email, is_active: true })
        .forUpdate()
        .first('id');
      if (!user) return false;

      const recovery = await trx('auth_password_recovery_tokens')
        .where({
          tenant_id: tenant.id,
          user_id: user.id,
          token_hash: input.tokenHash,
        })
        .whereNull('used_at')
        .where('expires_at', '>', input.now)
        .forUpdate()
        .first('token_hash');
      if (!recovery) return false;

      await trx('users')
        .where({ tenant_id: tenant.id, id: user.id })
        .update({ password_hash: input.passwordHash });
      await trx('auth_password_recovery_tokens')
        .where({
          tenant_id: tenant.id,
          user_id: user.id,
          token_hash: input.tokenHash,
        })
        .update({ used_at: input.now });
      await trx('refresh_tokens')
        .where({ tenant_id: tenant.id })
        .whereIn('session_id', trx('auth_sessions')
          .select('id')
          .where({ tenant_id: tenant.id, user_id: user.id }))
        .whereNull('revoked_at')
        .update({ revoked_at: input.now });
      await trx('auth_sessions')
        .where({ tenant_id: tenant.id, user_id: user.id })
        .whereNull('revoked_at')
        .update({ revoked_at: input.now });
      await trx('api_keys')
        .where({ tenant_id: tenant.id, user_id: user.id })
        .whereNull('revoked_at')
        .update({ revoked_at: input.now });
      await trx('audit_logs').insert({
        tenant_id: tenant.id,
        actor_user_id: user.id,
        action: 'auth.password.recovery.completed',
        entity_type: 'user',
        entity_id: user.id,
        metadata: JSON.stringify({ sessionsRevoked: true }),
      });
      return true;
    });
  }

  async loadPrincipal(claims) {
    return this.db.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [claims.tid]);
      const session = await trx('auth_sessions')
        .where({
          tenant_id: claims.tid,
          id: claims.sid,
          user_id: claims.sub,
        })
        .whereNull('revoked_at')
        .where('expires_at', '>', trx.fn.now())
        .first('id');
      if (!session) return null;

      const user = await trx('users')
        .where({ tenant_id: claims.tid, id: claims.sub, is_active: true })
        .first(['id', 'tenant_id', 'email', 'display_name']);
      if (!user) return null;
      return this.attachAuthorization(user, trx);
    });
  }

  async authenticateApiKey(input) {
    return this.db.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [input.tenantId]);
      const tenant = await trx('tenants')
        .where({ id: input.tenantId, is_active: true })
        .first('id');
      if (!tenant) return null;

      const key = await trx('api_keys')
        .where({
          tenant_id: input.tenantId,
          id: input.keyId,
          key_hash: input.keyHash,
        })
        .whereNull('revoked_at')
        .where('expires_at', '>', trx.fn.now())
        .first(['id', 'user_id', 'permissions', 'last_used_at']);
      if (!key) return null;

      const user = await trx('users')
        .where({ tenant_id: input.tenantId, id: key.user_id, is_active: true })
        .first(['id', 'tenant_id', 'email', 'display_name']);
      if (!user) return null;
      const principal = await this.attachAuthorization(user, trx);
      if (principal.mfaEnrollmentRequired) return null;

      const permissions = key.permissions
        .filter((permission) => principal.permissions.includes(permission));
      if (!permissions.length) return null;

      const lastUsedAt = key.last_used_at
        ? new Date(key.last_used_at).getTime()
        : 0;
      if (!lastUsedAt || Date.now() - lastUsedAt >= 5 * 60 * 1000) {
        await trx('api_keys')
          .where({ tenant_id: input.tenantId, id: input.keyId })
          .whereNull('revoked_at')
          .update({ last_used_at: trx.fn.now() });
      }

      return {
        ...principal,
        permissions,
        apiKeyId: key.id,
        authenticationMethod: 'api_key',
      };
    });
  }

  async rotateRefreshToken(tenantId, sessionId, tokenHash, replacement, now) {
    return this.db.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      const session = await trx('auth_sessions')
        .where({ tenant_id: tenantId, id: sessionId })
        .forUpdate()
        .first();
      if (!session || session.expires_at <= now || session.revoked_at) {
        return { status: 'invalid' };
      }

      const token = await trx('refresh_tokens')
        .where({ tenant_id: tenantId, session_id: sessionId, token_hash: tokenHash })
        .forUpdate()
        .first();
      if (!token) return { status: 'invalid' };

      if (token.revoked_at) {
        await trx('auth_sessions')
          .where({ tenant_id: tenantId, id: sessionId })
          .update({ revoked_at: now });
        await trx('refresh_tokens')
          .where({ tenant_id: tenantId, session_id: sessionId })
          .whereNull('revoked_at')
          .update({ revoked_at: now });
        return { status: 'reused' };
      }
      if (token.expires_at <= now) return { status: 'invalid' };

      const user = await trx('users')
        .where({ tenant_id: tenantId, id: session.user_id, is_active: true })
        .first(['id', 'tenant_id', 'email', 'display_name']);
      if (!user) {
        await trx('auth_sessions')
          .where({ tenant_id: tenantId, id: sessionId })
          .update({ revoked_at: now });
        await trx('refresh_tokens')
          .where({ tenant_id: tenantId, session_id: sessionId })
          .whereNull('revoked_at')
          .update({ revoked_at: now });
        return { status: 'invalid' };
      }

      await trx('refresh_tokens')
        .where({ tenant_id: tenantId, id: token.id })
        .update({ revoked_at: now, replaced_by_id: replacement.id });
      await trx('refresh_tokens').insert({
        id: replacement.id,
        tenant_id: tenantId,
        session_id: sessionId,
        token_hash: replacement.tokenHash,
        expires_at: session.expires_at,
      });
      await trx('audit_logs').insert({
        tenant_id: tenantId,
        actor_user_id: user.id,
        action: 'auth.refresh.rotated',
        entity_type: 'auth_session',
        entity_id: sessionId,
        metadata: JSON.stringify({}),
      });

      return {
        status: 'rotated',
        user: await this.attachAuthorization(user, trx),
        sessionId,
        sessionExpiresAt: session.expires_at,
      };
    });
  }

  async revokeRefreshToken(tenantId, sessionId, tokenHash, now) {
    return this.db.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      const token = await trx('refresh_tokens')
        .where({ tenant_id: tenantId, session_id: sessionId, token_hash: tokenHash })
        .first(['id']);
      if (!token) return false;

      await trx('auth_sessions')
        .where({ tenant_id: tenantId, id: sessionId })
        .whereNull('revoked_at')
        .update({ revoked_at: now });
      await trx('refresh_tokens')
        .where({ tenant_id: tenantId, session_id: sessionId })
        .whereNull('revoked_at')
        .update({ revoked_at: now });
      const session = await trx('auth_sessions')
        .where({ tenant_id: tenantId, id: sessionId })
        .first(['user_id']);
      await trx('audit_logs').insert({
        tenant_id: tenantId,
        actor_user_id: session.user_id,
        action: 'auth.session.revoked',
        entity_type: 'auth_session',
        entity_id: sessionId,
        metadata: JSON.stringify({}),
      });
      return true;
    });
  }

  async createUser(tenantId, actorId, input) {
    return this.db.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      const [user] = await trx('users')
        .insert({
          tenant_id: tenantId,
          email: input.email,
          password_hash: input.passwordHash,
          display_name: input.displayName,
        })
        .returning(['id', 'tenant_id', 'email', 'display_name', 'created_at']);

      await trx('user_roles').insert({
        tenant_id: tenantId,
        user_id: user.id,
        role_code: input.role,
        assigned_by: actorId,
      });
      await trx('audit_logs').insert({
        tenant_id: tenantId,
        actor_user_id: actorId,
        action: 'auth.user.created',
        entity_type: 'user',
        entity_id: user.id,
        metadata: JSON.stringify({ role: input.role }),
      });

      return { ...user, roles: [input.role] };
    });
  }

  async listUsers(tenantId, input, trx) {
    const applyFilters = (query) => {
      query.where('users.tenant_id', tenantId);
      if (input.isActive !== undefined) query.where('users.is_active', input.isActive);
      if (input.search) {
        const pattern = `%${input.search.replace(/[\\%_]/g, '\\$&')}%`;
        query.where((builder) => builder.whereILike('users.email', pattern)
          .orWhereILike('users.display_name', pattern));
      }
      return query;
    };
    const count = await applyFilters(trx('users')).count({ total: 'users.id' }).first();
    const users = await applyFilters(trx('users'))
      .select('users.id', 'users.email', 'users.display_name', 'users.is_active', 'users.version', 'users.created_at')
      .select(trx.raw(`coalesce((select json_agg(ur.role_code order by ur.role_code) from user_roles ur where ur.tenant_id = users.tenant_id and ur.user_id = users.id), '[]'::json) as roles`))
      .orderBy('users.email').orderBy('users.id')
      .limit(input.limit).offset((input.page - 1) * input.limit);
    const total = Number(count.total);
    return { data: users, pagination: { page: input.page, limit: input.limit, total, pages: total ? Math.ceil(total / input.limit) : 0 } };
  }

  async getUserForDirectory(tenantId, userId, trx) {
    const user = await trx('users').where({ tenant_id: tenantId, id: userId })
      .first(['id', 'email', 'display_name', 'is_active', 'version', 'created_at']);
    if (!user) return null;
    const roles = await trx('user_roles').where({ tenant_id: tenantId, user_id: userId })
      .orderBy('role_code').pluck('role_code');
    return { ...user, roles };
  }

  async updateUser(tenantId, actorId, userId, input, trx) {
    let activeAdmins = null;
    if (input.isActive === false) {
      activeAdmins = await trx('users')
        .join('user_roles', function joinAdminRole() {
          this.on('user_roles.tenant_id', '=', 'users.tenant_id')
            .andOn('user_roles.user_id', '=', 'users.id');
        })
        .where({ 'users.tenant_id': tenantId, 'users.is_active': true, 'user_roles.role_code': 'ORG_ADMIN' })
        .orderBy('users.id')
        .forUpdate()
        .select('users.id');
    }
    const target = await trx('users').where({ tenant_id: tenantId, id: userId })
      .forUpdate().first(['id', 'email', 'display_name', 'is_active', 'version', 'created_at']);
    if (!target) return 'not_found';
    if (target.version !== input.expectedVersion) return 'version_conflict';

    const changes = {};
    if (input.displayName !== undefined && input.displayName !== target.display_name) {
      changes.display_name = input.displayName;
    }
    if (input.isActive !== undefined && input.isActive !== target.is_active) {
      changes.is_active = input.isActive;
    }
    if (Object.keys(changes).length === 0) return 'no_change';

    if (changes.is_active === false) {
      const targetIsActiveAdmin = activeAdmins.some((admin) => admin.id === userId);
      if (activeAdmins.length <= 1 && targetIsActiveAdmin) {
        return 'last_active_admin';
      }
    }

    const nextVersion = target.version + 1;
    const [updated] = await trx('users').where({
      tenant_id: tenantId,
      id: userId,
      version: input.expectedVersion,
    }).update({ ...changes, version: nextVersion, updated_at: trx.fn.now() })
      .returning(['id', 'email', 'display_name', 'is_active', 'version', 'created_at']);
    if (!updated) return 'version_conflict';

    if (changes.is_active === false) {
      const now = trx.fn.now();
      await trx('auth_sessions').where({ tenant_id: tenantId, user_id: userId })
        .whereNull('revoked_at').update({ revoked_at: now });
      await trx('refresh_tokens').where({ tenant_id: tenantId })
        .whereIn('session_id', trx('auth_sessions').select('id').where({ tenant_id: tenantId, user_id: userId }))
        .whereNull('revoked_at').update({ revoked_at: now });
    }

    await trx('audit_logs').insert({
      tenant_id: tenantId,
      actor_user_id: actorId,
      action: changes.is_active === false ? 'auth.user.deactivated' : 'auth.user.updated',
      entity_type: 'user',
      entity_id: userId,
      metadata: JSON.stringify({ fields: Object.keys(changes).sort(), version: nextVersion }),
    });
    const roles = await trx('user_roles').where({ tenant_id: tenantId, user_id: userId })
      .orderBy('role_code').pluck('role_code');
    return { ...updated, roles };
  }
}

Inject(KNEX)(AuthRepository, undefined, 0);
Injectable()(AuthRepository);

module.exports = { AuthRepository };
