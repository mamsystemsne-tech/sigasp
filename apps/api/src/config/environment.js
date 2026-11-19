'use strict';

const { z } = require('zod');

const DEFAULT_DEV_JWT_SECRET = 'development-only-secret-change-before-production';
const MINIMUM_PRODUCTION_SECRET_BYTES = 32;
const MFA_ENCRYPTION_KEY_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function isValidProductionSecret(value) {
  return typeof value === 'string'
    && Buffer.byteLength(value, 'utf8') >= MINIMUM_PRODUCTION_SECRET_BYTES
    && !/CHANGE_ME/i.test(value);
}

function isValidMfaEncryptionKey(value) {
  if (typeof value !== 'string' || !MFA_ENCRYPTION_KEY_PATTERN.test(value)) return false;
  const key = Buffer.from(value, 'base64url');
  return key.length === 32 && key.toString('base64url') === value;
}

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  DATABASE_HOST: z.string().min(1).default('127.0.0.1'),
  DATABASE_PORT: z.coerce.number().int().min(1).max(65535).default(5432),
  DATABASE_NAME: z.string().min(1).default('sigasp'),
  DATABASE_USER: z.string().min(1).default('sigasp_app'),
  DATABASE_PASSWORD: z.string().min(1, 'DATABASE_PASSWORD est requis'),
  MIGRATION_DATABASE_USER: z.string().min(1).default('sigasp_migrator'),
  MIGRATION_DATABASE_PASSWORD: z.string().min(1).optional(),
  DATABASE_POOL_MIN: z.coerce.number().int().min(0).default(2),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).default(10),
  DATABASE_SSL: z.union([
    z.boolean(),
    z.enum(['true', 'false']).transform((value) => value === 'true'),
  ]).default(false),
  JWT_ACCESS_SECRET: z.string().default(DEFAULT_DEV_JWT_SECRET),
  MFA_ENCRYPTION_KEY: z.string().optional(),
  JWT_ACCESS_TTL: z.string().min(1).default('15m'),
  AUTH_REFRESH_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(14),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  THROTTLE_TTL: z.coerce.number().int().min(1).max(2147483647).default(60000),
  THROTTLE_LIMIT: z.coerce.number().int().min(1).default(100),
  AUTH_LOGIN_WINDOW_MS: z.coerce.number().int().min(1).max(2147483647).default(900000),
  AUTH_LOGIN_IP_LIMIT: z.coerce.number().int().min(1).default(60),
  AUTH_LOGIN_ACCOUNT_LIMIT: z.coerce.number().int().min(1).default(12),
}).passthrough().superRefine((env, context) => {
  if (env.DATABASE_POOL_MAX < env.DATABASE_POOL_MIN) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['DATABASE_POOL_MAX'],
      message: 'DATABASE_POOL_MAX doit être supérieur ou égal à DATABASE_POOL_MIN',
    });
  }

  if (env.NODE_ENV === 'production') {
    if (!isValidProductionSecret(env.DATABASE_PASSWORD)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['DATABASE_PASSWORD'], message: 'Un mot de passe d’au moins 32 octets est requis en production' });
    }
    if (!isValidProductionSecret(env.JWT_ACCESS_SECRET)
      || env.JWT_ACCESS_SECRET === DEFAULT_DEV_JWT_SECRET) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['JWT_ACCESS_SECRET'], message: 'Un secret d’au moins 32 octets est requis en production' });
    }
    if (env.MFA_ENCRYPTION_KEY !== undefined
      && (!isValidProductionSecret(env.MFA_ENCRYPTION_KEY)
        || !isValidMfaEncryptionKey(env.MFA_ENCRYPTION_KEY))) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['MFA_ENCRYPTION_KEY'],
        message: 'MFA_ENCRYPTION_KEY doit encoder exactement 32 octets en base64url sans placeholder',
      });
    }
    if (env.MIGRATION_DATABASE_PASSWORD !== undefined
      && !isValidProductionSecret(env.MIGRATION_DATABASE_PASSWORD)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['MIGRATION_DATABASE_PASSWORD'],
        message: 'Un mot de passe de migration d’au moins 32 octets est requis en production',
      });
    }

    const configuredSecrets = [
      ['DATABASE_PASSWORD', env.DATABASE_PASSWORD],
      ['JWT_ACCESS_SECRET', env.JWT_ACCESS_SECRET],
      ['MIGRATION_DATABASE_PASSWORD', env.MIGRATION_DATABASE_PASSWORD],
      ['MFA_ENCRYPTION_KEY', env.MFA_ENCRYPTION_KEY],
    ].filter(([, value]) => value !== undefined);
    for (let index = 0; index < configuredSecrets.length; index += 1) {
      for (let otherIndex = index + 1; otherIndex < configuredSecrets.length; otherIndex += 1) {
        if (configuredSecrets[index][1] === configuredSecrets[otherIndex][1]) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: [configuredSecrets[otherIndex][0]],
            message: 'Les secrets runtime, migration et JWT doivent être distincts en production',
          });
        }
      }
    }
  }
});

function parseEnvironment(environment) {
  return environmentSchema.parse(environment);
}

function createKnexEnvironments(env, role = 'runtime') {
  if (!['runtime', 'migration'].includes(role)) throw new Error(`Rôle Knex inconnu: ${role}`);
  const migration = role === 'migration';
  if (migration && env.NODE_ENV === 'production') {
    if (!isValidProductionSecret(env.MIGRATION_DATABASE_PASSWORD)) {
      throw new Error('MIGRATION_DATABASE_PASSWORD must be a non-placeholder secret with at least 32 bytes in production');
    }
    if (env.MIGRATION_DATABASE_USER === env.DATABASE_USER) {
      throw new Error('MIGRATION_DATABASE_USER and DATABASE_USER must identify distinct roles in production');
    }
    if (env.MIGRATION_DATABASE_PASSWORD === env.DATABASE_PASSWORD
      || env.MIGRATION_DATABASE_PASSWORD === env.JWT_ACCESS_SECRET) {
      throw new Error('Migration, runtime database, and JWT secrets must be distinct in production');
    }
  }
  if (!migration && env.NODE_ENV === 'production'
    && (!isValidProductionSecret(env.MFA_ENCRYPTION_KEY)
      || !isValidMfaEncryptionKey(env.MFA_ENCRYPTION_KEY))) {
    throw new Error('MFA_ENCRYPTION_KEY must be configured as a distinct base64url 32-byte secret in production');
  }
  const common = {
    client: 'pg',
    connection: {
      host: env.DATABASE_HOST,
      port: env.DATABASE_PORT,
      database: env.DATABASE_NAME,
      user: migration ? env.MIGRATION_DATABASE_USER : env.DATABASE_USER,
      password: migration ? (env.MIGRATION_DATABASE_PASSWORD || env.DATABASE_PASSWORD) : env.DATABASE_PASSWORD,
      ssl: env.DATABASE_SSL ? { rejectUnauthorized: true } : false,
    },
    pool: { min: env.DATABASE_POOL_MIN, max: env.DATABASE_POOL_MAX },
    migrations: { directory: './src/database/migrations', tableName: 'knex_migrations', extension: 'js', loadExtensions: ['.js'] },
    seeds: { directory: './src/database/seeds', loadExtensions: ['.js'] },
  };

  return {
    development: common,
    test: { ...common, pool: { min: 1, max: 3 } },
    production: { ...common, pool: { min: 2, max: 20 } },
  };
}

module.exports = { environmentSchema, parseEnvironment, createKnexEnvironments };
