'use strict';

const { randomBytes, randomUUID } = require('node:crypto');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const knexFactory = require('knex');
const { bootstrapFirstAdmin } = require('../../api/src/modules/auth/bootstrap-admin');

function assertDisposableDatabase() {
  const required = {
    NODE_ENV: 'test',
    RUN_PG_INTEGRATION: 'true',
    WEB_E2E_DISPOSABLE_DB: 'true',
  };
  for (const [name, expected] of Object.entries(required)) {
    if (process.env[name] !== expected) {
      throw new Error(`${name}=${expected} est requis pour l’E2E PostgreSQL jetable.`);
    }
  }
  if (!['127.0.0.1', 'localhost'].includes(process.env.DATABASE_HOST)) {
    throw new Error('L’E2E réel est limité à PostgreSQL local jetable.');
  }
  if (process.env.CI !== 'true' && !/(?:e2e|test)/i.test(process.env.DATABASE_NAME || '')) {
    throw new Error('DATABASE_NAME doit identifier explicitement une base test/e2e.');
  }
}

async function seedAdmin() {
  const migrationConfig = require('../../api/knexfile');
  const database = knexFactory(migrationConfig.test);
  const tenantCode = `WEB-E2E-${randomUUID()}`;
  const email = `admin-${randomUUID()}@example.test`;
  const password = randomBytes(32).toString('base64url');

  try {
    await database('tenants').insert({
      code: tenantCode,
      name: 'Playwright real API test',
    });
    await bootstrapFirstAdmin(database, {
      tenantCode,
      email,
      displayName: 'Playwright E2E Administrator',
      password,
    });
    return { tenantCode, email, password };
  } finally {
    await database.destroy();
  }
}

async function main() {
  assertDisposableDatabase();
  process.env.JWT_ACCESS_SECRET = randomBytes(32).toString('base64url');
  process.env.MFA_ENCRYPTION_KEY = randomBytes(32).toString('base64url');
  const credentials = await seedAdmin();
  const webDirectory = path.resolve(__dirname, '..');
  const playwrightCli = path.resolve(
    __dirname,
    '../../../node_modules/@playwright/test/cli.js',
  );
  const result = spawnSync(process.execPath, [
    playwrightCli,
    'test',
    '--config',
    'playwright.real.config.js',
  ], {
    cwd: webDirectory,
    env: { ...process.env, ...{
      WEB_E2E_ADMIN_TENANT_CODE: credentials.tenantCode,
      WEB_E2E_ADMIN_EMAIL: credentials.email,
      WEB_E2E_ADMIN_PASSWORD: credentials.password,
    } },
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  process.exitCode = result.status === null ? 1 : result.status;
}

main().catch((error) => {
  process.stderr.write(`Échec de l’E2E navigateur/API réel: ${error.message}\n`);
  process.exitCode = 1;
});
