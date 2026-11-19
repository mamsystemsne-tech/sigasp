'use strict';

const path = require('node:path');
require('dotenv').config({ path: process.env.ENV_FILE || path.resolve(__dirname, '../../../.env') });
const knexFactory = require('knex');
const knexConfig = require('../knexfile');
const { bootstrapFirstAdmin } = require('../src/modules/auth/bootstrap-admin');

async function main() {
  const required = [
    'BOOTSTRAP_ADMIN_TENANT_CODE',
    'BOOTSTRAP_ADMIN_EMAIL',
    'BOOTSTRAP_ADMIN_NAME',
    'BOOTSTRAP_ADMIN_PASSWORD',
  ];
  const values = Object.fromEntries(required.map((key) => [key, process.env[key]]));
  for (const key of required) {
    if (!values[key]) throw new Error(`${key} doit être fourni temporairement dans l'environnement.`);
  }
  delete process.env.BOOTSTRAP_ADMIN_PASSWORD;

  const db = knexFactory(knexConfig.development);
  try {
    const user = await bootstrapFirstAdmin(db, {
      tenantCode: values.BOOTSTRAP_ADMIN_TENANT_CODE,
      email: values.BOOTSTRAP_ADMIN_EMAIL,
      displayName: values.BOOTSTRAP_ADMIN_NAME,
      password: values.BOOTSTRAP_ADMIN_PASSWORD,
    });
    process.stdout.write(`Administrateur initial créé pour ${user.email} (${user.tenant_id}).\n`);
  } finally {
    await db.destroy();
  }
}

main().catch((error) => {
  process.stderr.write(`Échec du bootstrap administrateur: ${error.message}\n`);
  process.exitCode = 1;
});
