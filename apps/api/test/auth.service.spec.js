const { randomBytes } = require('node:crypto');
const { AccessTokenService } = require('../src/modules/auth/access-token.service');
const {
  MfaService,
  decodeBase32,
  encodeBase32,
  generateTotpCode,
  hashRecoveryCode,
  verifyTotpCode,
} = require('../src/modules/auth/mfa.service');
const { hashPassword, verifyPassword } = require('../src/modules/auth/password-hasher');
const {
  hashApiKeyToken,
  makeApiKeyToken,
  parseApiKeyToken,
  parseRefreshToken,
  makeRefreshToken,
} = require('../src/modules/auth/auth.service');
const {
  apiKeyCreateSchema,
  apiKeysListSchema,
  mfaPolicySchema,
  mfaRecoveryApprovalSchema,
  mfaRecoveryRequestSchema,
} = require('../src/modules/auth/auth.schemas');

describe('authentication primitives', () => {
  it('hashes passwords with unique salts and verifies them safely', async () => {
    const password = randomBytes(32).toString('base64url');
    const first = await hashPassword(password);
    const second = await hashPassword(password);

    expect(first).not.toBe(second);
    await expect(verifyPassword(password, first)).resolves.toBe(true);
    await expect(verifyPassword(randomBytes(32).toString('base64url'), first)).resolves.toBe(false);
    await expect(verifyPassword('anything', 'invalid-hash')).resolves.toBe(false);
  });

  it('issues and validates signed access tokens with bounded lifetimes', () => {
    const secret = randomBytes(48).toString('base64url');
    const service = new AccessTokenService({
      get: (key) => ({
        JWT_ACCESS_SECRET: secret,
        JWT_ACCESS_TTL: '15m',
      })[key],
    });
    const user = {
      id: 'c3d48f48-9846-4aeb-8e43-0d3578f63d8b',
      tenant_id: '585bba88-4a9d-4c7e-84d0-295e17d26917',
    };
    const result = service.sign(user, '639e3898-0aab-461c-b9e3-1ad36c348489', 1000);

    expect(result.expiresIn).toBe(900);
    expect(service.verify(result.accessToken, 1001)).toMatchObject({
      sub: user.id,
      tid: user.tenant_id,
      exp: 1900,
    });
    expect(service.verify(result.accessToken, 1900)).toBeNull();
    const [header, payload, signature] = result.accessToken.split('.');
    const changedPayload = `${payload[0] === 'A' ? 'B' : 'A'}${payload.slice(1)}`;
    expect(service.verify(`${header}.${changedPayload}.${signature}`, 1001)).toBeNull();
  });

  it('rejects short signing keys and malformed refresh tokens', () => {
    expect(() => new AccessTokenService({
      get: (key) => ({ JWT_ACCESS_SECRET: randomBytes(8).toString('base64url'), JWT_ACCESS_TTL: '15m' })[key],
    })).toThrow(/32 octets/);

    const refresh = makeRefreshToken(
      'c3d48f48-9846-4aeb-8e43-0d3578f63d8b',
      '585bba88-4a9d-4c7e-84d0-295e17d26917',
    );
    expect(parseRefreshToken(refresh.token)).toMatchObject({
      tenantId: 'c3d48f48-9846-4aeb-8e43-0d3578f63d8b',
      sessionId: '585bba88-4a9d-4c7e-84d0-295e17d26917',
    });
    expect(parseRefreshToken('invalid')).toBeNull();
  });

  it('provides a generic unauthorized response for invalid credentials', async () => {
    const { AuthService } = require('../src/modules/auth/auth.service');
    const service = new AuthService(
      { findUserForLogin: vi.fn().mockResolvedValue(null) },
      {},
      {},
      { get: () => 14 },
    );

    await expect(service.login({
      tenantCode: 'NOT-A-TENANT',
      email: 'unknown@example.test',
      password: randomBytes(32).toString('base64url'),
    })).rejects.toMatchObject({
      response: { code: 'INVALID_CREDENTIALS' },
    });
  });

  it('encodes and decodes Base32 secrets and verifies RFC 6238 TOTP vectors', () => {
    const secretBytes = Buffer.from('12345678901234567890');
    const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

    expect(decodeBase32(secret)).toEqual(secretBytes);
    expect(encodeBase32(secretBytes)).toBe(secret);
    expect(generateTotpCode(secret, 1)).toBe('287082');
    expect(verifyTotpCode(secret, '287082', 59_000)).toBe(1);
    expect(verifyTotpCode(secret, '287082', 59_000, 1)).toBeNull();
    expect(verifyTotpCode(secret, '000000', 59_000)).toBeNull();
  });

  it('encrypts MFA secrets with authenticated encryption and creates hashed one-time codes', () => {
    const key = randomBytes(32).toString('base64url');
    const service = new MfaService({ get: () => key });
    const secret = service.generateSecret();
    const encrypted = service.encryptSecret(secret);
    const recovery = service.createRecoveryCodes();

    expect(service.decryptSecret({
      secret_ciphertext: encrypted.secretCiphertext,
      secret_iv: encrypted.secretIv,
      secret_tag: encrypted.secretTag,
    })).toBe(secret);
    expect(() => service.decryptSecret({
      secret_ciphertext: encrypted.secretCiphertext,
      secret_iv: encrypted.secretIv,
      secret_tag: randomBytes(16).toString('base64url'),
    })).toThrow();
    expect(recovery.codes).toHaveLength(10);
    expect(new Set(recovery.codes).size).toBe(10);
    expect(recovery.hashes).toHaveLength(10);
    expect(recovery.hashes.every((hash) => !recovery.codes.includes(hash))).toBe(true);
    expect(hashRecoveryCode(recovery.codes[0])).toBe(recovery.hashes[0]);
  });

  it('validates unique supported roles in tenant MFA policies', () => {
    expect(mfaPolicySchema.parse({
      requiredRoles: ['STOCK_VIEWER', 'ORG_ADMIN'],
    })).toEqual({ requiredRoles: ['ORG_ADMIN', 'STOCK_VIEWER'] });
    expect(mfaPolicySchema.safeParse({
      requiredRoles: ['ORG_ADMIN', 'ORG_ADMIN'],
    }).success).toBe(false);
    expect(mfaPolicySchema.safeParse({
      requiredRoles: ['UNKNOWN_ROLE'],
    }).success).toBe(false);
  });

  it('requires a current password and bounded ticket reference for MFA recovery', () => {
    expect(mfaRecoveryRequestSchema.parse({
      currentPassword: 'a-valid-current-password',
      caseReference: 'SEC-42',
      mfaCode: '123456',
    })).toEqual({
      currentPassword: 'a-valid-current-password',
      caseReference: 'SEC-42',
      mfaCode: '123456',
    });
    expect(mfaRecoveryRequestSchema.safeParse({
      currentPassword: 'short',
      caseReference: 'SEC-42',
      mfaCode: '123456',
    }).success).toBe(false);
    expect(mfaRecoveryRequestSchema.safeParse({
      currentPassword: 'a-valid-current-password',
      caseReference: 'private user details',
      mfaCode: '123456',
    }).success).toBe(false);
    expect(mfaRecoveryApprovalSchema.safeParse({
      currentPassword: 'a-valid-current-password',
      caseReference: 'SEC-42',
    }).success).toBe(false);
  });

  it('creates strictly bounded API key credentials and query scopes', () => {
    const tenantId = '585bba88-4a9d-4c7e-84d0-295e17d26917';
    const keyId = '639e3898-0aab-461c-b9e3-1ad36c348489';
    const { token, keyHash } = makeApiKeyToken(tenantId, keyId);
    expect(parseApiKeyToken(token)).toEqual({
      tenantId,
      keyId,
      keyHash: hashApiKeyToken(token),
    });
    expect(keyHash).toBe(hashApiKeyToken(token));
    expect(parseApiKeyToken(`${token}.extra`)).toBeNull();
    expect(parseApiKeyToken(token.replace(tenantId, 'invalid'))).toBeNull();

    expect(apiKeyCreateSchema.parse({
      name: 'Stock read integration',
      permissions: ['stock:read'],
      currentPassword: 'a-valid-current-password',
      mfaCode: '123456',
    })).toMatchObject({ expiresInDays: 30 });
    expect(apiKeyCreateSchema.safeParse({
      name: 'Invalid key scopes',
      permissions: ['stock:read', 'stock:read'],
      currentPassword: 'a-valid-current-password',
      mfaCode: '123456',
    }).success).toBe(false);
    expect(apiKeyCreateSchema.safeParse({
      name: 'Missing MFA step-up',
      permissions: ['stock:read'],
      currentPassword: 'a-valid-current-password',
    }).success).toBe(false);
    expect(apiKeysListSchema.parse({ page: '2', limit: '50' })).toEqual({
      page: 2,
      limit: 50,
    });
  });
});
