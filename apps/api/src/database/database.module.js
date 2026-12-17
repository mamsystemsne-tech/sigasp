const { Module, Global } = require('@nestjs/common');
const { ConfigService } = require('@nestjs/config');
const knex = require('knex'); const { KNEX } = require('./database.constants');
const { DatabaseHealthService } = require('./database-health.service');
const { TransactionService } = require('./transaction.service');
const { PostgresThrottlerStorage } = require('../common/postgres-throttler.storage');
const { createKnexEnvironments, parseEnvironment } = require('../config/environment');
const environmentKeys = [
  'NODE_ENV', 'DATABASE_HOST', 'DATABASE_PORT', 'DATABASE_NAME', 'DATABASE_USER',
  'DATABASE_PASSWORD', 'MIGRATION_DATABASE_USER', 'MIGRATION_DATABASE_PASSWORD',
  'DATABASE_POOL_MIN', 'DATABASE_POOL_MAX', 'DATABASE_SSL',
  'DATABASE_POOL_IDLE_TIMEOUT_MS',
  'JWT_ACCESS_SECRET', 'MFA_ENCRYPTION_KEY', 'JWT_ACCESS_TTL', 'AUTH_REFRESH_TTL_DAYS', 'CORS_ORIGINS', 'PORT', 'LOG_LEVEL',
  'THROTTLE_TTL', 'THROTTLE_LIMIT', 'AUTH_LOGIN_WINDOW_MS',
  'AUTH_LOGIN_IP_LIMIT', 'AUTH_LOGIN_ACCOUNT_LIMIT',
];
const knexProvider={
  provide:KNEX,
  useFactory:(configService)=>{
    const values=Object.fromEntries(environmentKeys.map((key)=>[key,configService.get(key)]));
    const env=parseEnvironment(values);
    return knex(createKnexEnvironments(env)[env.NODE_ENV]);
  },
  inject:[ConfigService],
};
class DatabaseModule {}
Global()(DatabaseModule); Module({providers:[knexProvider,DatabaseHealthService,TransactionService,PostgresThrottlerStorage],exports:[KNEX,DatabaseHealthService,TransactionService,PostgresThrottlerStorage]})(DatabaseModule);
module.exports={DatabaseModule};
