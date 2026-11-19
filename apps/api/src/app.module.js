const { Module } = require('@nestjs/common');
const { APP_GUARD } = require('@nestjs/core');
const { ConfigModule, ConfigService } = require('@nestjs/config');
const { ThrottlerGuard, ThrottlerModule } = require('@nestjs/throttler');
const path = require('node:path');
const { environmentSchema } = require('./config/environment');
const { HttpExceptionFilter } = require('./common/http-exception.filter');
const { DatabaseModule } = require('./database/database.module');
const { PostgresThrottlerStorage } = require('./common/postgres-throttler.storage');
const { HealthModule } = require('./modules/health/health.module');
const { DomainModules } = require('./modules/domain-modules');
const { AuthModule } = require('./modules/auth/auth.module');
const {
  getAuthAccountTracker,
  skipAuthLoginThrottling,
} = require('./common/auth-throttling');
class AppModule {}
const configModule = ConfigModule.forRoot({
  isGlobal: true,
  envFilePath: process.env.ENV_FILE || path.resolve(__dirname, '../../../.env'),
  validationSchema: environmentSchema,
});
const throttlerModule = ThrottlerModule.forRootAsync({
  imports: [ConfigModule, DatabaseModule],
  inject: [ConfigService, PostgresThrottlerStorage],
  useFactory: (config, storage) => ({
    storage,
    throttlers: [{
      ttl: config.get('THROTTLE_TTL'),
      limit: config.get('THROTTLE_LIMIT'),
    }, {
      name: 'auth-login-ip',
      ttl: config.get('AUTH_LOGIN_WINDOW_MS'),
      limit: config.get('AUTH_LOGIN_IP_LIMIT'),
      skipIf: skipAuthLoginThrottling,
    }, {
      name: 'auth-login-account',
      ttl: config.get('AUTH_LOGIN_WINDOW_MS'),
      limit: config.get('AUTH_LOGIN_ACCOUNT_LIMIT'),
      getTracker: getAuthAccountTracker,
      skipIf: skipAuthLoginThrottling,
    }],
  }),
});
Module({
  imports:[configModule,throttlerModule,DatabaseModule,AuthModule,HealthModule,...DomainModules],
  providers:[{provide:APP_GUARD,useClass:ThrottlerGuard}],
})(AppModule);
module.exports={AppModule};
