const { randomBytes } = require('node:crypto');
const { parseEnvironment } = require('../src/config/environment');
const { createKnexEnvironments } = require('../src/config/environment');

describe('environment configuration', () => {
  it('applies development defaults and converts numeric settings', () => {
    const env = parseEnvironment({ DATABASE_PASSWORD: 'local-test-password' });

    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(3000);
    expect(env.DATABASE_PORT).toBe(5432);
    expect(env.DATABASE_SSL).toBe(false);
  });

  it('rejects placeholder secrets in production', () => {
    expect(() => parseEnvironment({
      NODE_ENV: 'production',
      DATABASE_PASSWORD: 'CHANGE_ME_DATABASE_PASSWORD',
      JWT_ACCESS_SECRET: 'CHANGE_ME_WITH_32_CHARS_OR_MORE',
    })).toThrow();
  });

  it('rejects embedded, case-insensitive placeholders in configured production secrets', () => {
    expect(() => parseEnvironment({
      NODE_ENV: 'production',
      DATABASE_PASSWORD: 'd'.repeat(24) + 'change_me' + 'x'.repeat(8),
      JWT_ACCESS_SECRET: 'j'.repeat(40),
    })).toThrow(/DATABASE_PASSWORD/);
    expect(() => parseEnvironment({
      NODE_ENV: 'production',
      DATABASE_PASSWORD: 'd'.repeat(40),
      JWT_ACCESS_SECRET: 'j'.repeat(40),
      MIGRATION_DATABASE_PASSWORD: 'm'.repeat(12) + 'Change_Me' + 'x'.repeat(12),
    })).toThrow(/MIGRATION_DATABASE_PASSWORD/);
  });

  it('requires distinct runtime, migration, and JWT secrets in production', () => {
    const sharedSecret = 's'.repeat(40);
    const mfaKey = randomBytes(32).toString('base64url');

    expect(() => parseEnvironment({
      NODE_ENV: 'production',
      DATABASE_PASSWORD: sharedSecret,
      JWT_ACCESS_SECRET: sharedSecret,
      MFA_ENCRYPTION_KEY: mfaKey,
    })).toThrow(/distincts/);

    expect(() => createKnexEnvironments({
      NODE_ENV: 'production',
      DATABASE_USER: 'sigasp_app',
      DATABASE_PASSWORD: sharedSecret,
      MIGRATION_DATABASE_USER: 'sigasp_migrator',
      MIGRATION_DATABASE_PASSWORD: sharedSecret,
      JWT_ACCESS_SECRET: 'j'.repeat(40),
    }, 'migration')).toThrow(/must be distinct/);
  });

  it('measures production secret strength in bytes', () => {
    expect(() => parseEnvironment({
      NODE_ENV: 'production',
      DATABASE_PASSWORD: 'd'.repeat(31),
      JWT_ACCESS_SECRET: 'j'.repeat(32),
    })).toThrow(/DATABASE_PASSWORD/);

    expect(parseEnvironment({
      NODE_ENV: 'production',
      DATABASE_PASSWORD: 'é'.repeat(16),
      JWT_ACCESS_SECRET: 'j'.repeat(32),
      MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64url'),
    }).DATABASE_PASSWORD).toBe('é'.repeat(16));
  });

  it('rejects the built-in development JWT secret in production', () => {
    expect(() => parseEnvironment({
      NODE_ENV: 'production',
      DATABASE_PASSWORD: 'd'.repeat(40),
    })).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('rejects a pool whose maximum is below its minimum', () => {
    expect(() => parseEnvironment({
      DATABASE_PASSWORD: 'local-test-password',
      DATABASE_POOL_MIN: '5',
      DATABASE_POOL_MAX: '2',
    })).toThrow(/DATABASE_POOL_MAX/);
  });

  it('honors production pool sizing and idle timeout overrides', () => {
    const env = parseEnvironment({
      NODE_ENV: 'production',
      DATABASE_PASSWORD: 'r'.repeat(40),
      MIGRATION_DATABASE_PASSWORD: 'm'.repeat(40),
      JWT_ACCESS_SECRET: 'j'.repeat(40),
      MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64url'),
      DATABASE_POOL_MIN: '1',
      DATABASE_POOL_MAX: '2',
      DATABASE_POOL_IDLE_TIMEOUT_MS: '5000',
    });

    expect(createKnexEnvironments(env).production.pool).toMatchObject({
      min: 1,
      max: 2,
      idleTimeoutMillis: 5000,
    });
    expect(() => parseEnvironment({
      DATABASE_PASSWORD: 'local-test-password',
      DATABASE_POOL_IDLE_TIMEOUT_MS: '2147483648',
    })).toThrow(/DATABASE_POOL_IDLE_TIMEOUT_MS/);
  });

  it('validates throttling settings as positive integers', () => {
    const env = parseEnvironment({
      DATABASE_PASSWORD: 'local-test-password',
      THROTTLE_TTL: '30000',
      THROTTLE_LIMIT: '50',
      AUTH_LOGIN_WINDOW_MS: '600000',
      AUTH_LOGIN_IP_LIMIT: '40',
      AUTH_LOGIN_ACCOUNT_LIMIT: '8',
    });

    expect(env.THROTTLE_TTL).toBe(30000);
    expect(env.THROTTLE_LIMIT).toBe(50);
    expect(env.AUTH_LOGIN_WINDOW_MS).toBe(600000);
    expect(env.AUTH_LOGIN_IP_LIMIT).toBe(40);
    expect(env.AUTH_LOGIN_ACCOUNT_LIMIT).toBe(8);
    expect(() => parseEnvironment({
      DATABASE_PASSWORD: 'local-test-password',
      AUTH_LOGIN_ACCOUNT_LIMIT: '0',
    })).toThrow(/AUTH_LOGIN_ACCOUNT_LIMIT/);
    expect(() => parseEnvironment({
      DATABASE_PASSWORD: 'local-test-password',
      AUTH_LOGIN_WINDOW_MS: '2147483648',
    })).toThrow(/AUTH_LOGIN_WINDOW_MS/);
  });

  it('uses separate runtime and migration roles in Knex configurations', () => {
    const env = parseEnvironment({
      DATABASE_PASSWORD: 'runtime-local-password',
      MIGRATION_DATABASE_USER: 'sigasp_migrator',
      MIGRATION_DATABASE_PASSWORD: 'migration-local-password',
    });
    const runtime = createKnexEnvironments(env, 'runtime').development.connection;
    const migration = createKnexEnvironments(env, 'migration').development.connection;

    expect(runtime.user).toBe('sigasp_app');
    expect(migration.user).toBe('sigasp_migrator');
    expect(migration.password).toBe('migration-local-password');
  });

  it('requires a distinct strong migration credential for production migrations', () => {
    const mfaKey = randomBytes(32).toString('base64url');
    const env = parseEnvironment({
      NODE_ENV: 'production',
      DATABASE_PASSWORD: 'r'.repeat(40),
      MIGRATION_DATABASE_USER: 'sigasp_app',
      MIGRATION_DATABASE_PASSWORD: 'm'.repeat(40),
      JWT_ACCESS_SECRET: 'j'.repeat(40),
      MFA_ENCRYPTION_KEY: mfaKey,
    });

    expect(() => createKnexEnvironments(env, 'migration')).toThrow(/distinct roles/);
    expect(createKnexEnvironments(env, 'runtime').production.connection.user).toBe('sigasp_app');
  });

  it('allows the migration job to omit runtime JWT and MFA secrets', () => {
    const env = parseEnvironment({
      NODE_ENV: 'production',
      DATABASE_USER: 'sigasp_app',
      DATABASE_PASSWORD: 'r'.repeat(40),
      MIGRATION_DATABASE_USER: 'sigasp_migrator',
      MIGRATION_DATABASE_PASSWORD: 'm'.repeat(40),
    }, 'migration');

    expect(env.MIGRATION_DATABASE_PASSWORD).toBe('m'.repeat(40));
  });

  it('requires an independent 32-byte MFA encryption key for production runtime', () => {
    const env = parseEnvironment({
      NODE_ENV: 'production',
      DATABASE_PASSWORD: 'r'.repeat(40),
      MIGRATION_DATABASE_USER: 'sigasp_migrator',
      MIGRATION_DATABASE_PASSWORD: 'm'.repeat(40),
      JWT_ACCESS_SECRET: 'j'.repeat(40),
      MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64url'),
    });

    expect(createKnexEnvironments(env, 'runtime').production.connection.user).toBe('sigasp_app');
    expect(() => parseEnvironment({
      NODE_ENV: 'production',
      DATABASE_PASSWORD: 'r'.repeat(40),
      JWT_ACCESS_SECRET: 'j'.repeat(40),
      MFA_ENCRYPTION_KEY: 'not-a-32-byte-key',
    })).toThrow(/MFA_ENCRYPTION_KEY/);
  });
});
