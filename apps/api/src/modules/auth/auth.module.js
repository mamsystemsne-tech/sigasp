'use strict';

const { Module } = require('@nestjs/common');
const { APP_GUARD } = require('@nestjs/core');
const { AccessTokenService } = require('./access-token.service');
const { AuthController } = require('./auth.controller');
const { AuthRepository } = require('./auth.repository');
const { AuthenticationGuard, PermissionsGuard } = require('./auth.guards');
const { AuthService } = require('./auth.service');
const { MfaService } = require('./mfa.service');

class AuthModule {}
Module({
  controllers: [AuthController],
  providers: [
    AuthRepository,
    { provide: 'AUTH_REPOSITORY', useExisting: AuthRepository },
    AccessTokenService,
    MfaService,
    AuthService,
    AuthenticationGuard,
    PermissionsGuard,
    { provide: APP_GUARD, useExisting: AuthenticationGuard },
    { provide: APP_GUARD, useExisting: PermissionsGuard },
  ],
  exports: [AuthService],
})(AuthModule);

module.exports = { AuthModule };
