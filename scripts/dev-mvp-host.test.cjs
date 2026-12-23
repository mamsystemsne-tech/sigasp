'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createHostDevEnvironment } = require('./dev-mvp-host.cjs');

test('MVP host dev profile targets the published Docker database and local API', () => {
  const root = path.resolve('sigasp-profile-test');
  const environment = createHostDevEnvironment(
    root,
    'DATABASE_HOST=db\nDATABASE_PORT=5432\nPOSTGRES_PUBLISHED_PORT=55432\n',
    { PATH: 'safe-path', DATABASE_PORT: '5432' },
  );

  assert.equal(environment.ENV_FILE, path.resolve(root, '.env.mvp.local'));
  assert.equal(environment.DATABASE_HOST, '127.0.0.1');
  assert.equal(environment.DATABASE_PORT, '55432');
  assert.equal(environment.NEXT_PUBLIC_SIGASP_API_URL, 'http://localhost:3000/api/v1');
  assert.equal(environment.CORS_ORIGINS, 'http://localhost:3001,http://127.0.0.1:3001');
  assert.equal(environment.PATH, 'safe-path');
});

test('MVP host dev refuses an invalid published PostgreSQL port', () => {
  assert.throws(
    () => createHostDevEnvironment(path.resolve('C:/sigasp'), 'POSTGRES_PUBLISHED_PORT=5432x\n', {}),
    /POSTGRES_PUBLISHED_PORT/,
  );
});
