'use strict';

const {
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} = require('@nestjs/common');
const { Reflector } = require('@nestjs/core');
const { AuthService } = require('./auth.service');
const {
  ALLOW_MFA_ENROLLMENT,
  PUBLIC_ROUTE,
  REQUIRED_PERMISSIONS,
} = require('../../common/auth-metadata');

class AuthenticationGuard {
  constructor(reflector, authService) {
    this.reflector = reflector;
    this.authService = authService;
  }

  async canActivate(context) {
    const isPublic = this.reflector.getAllAndOverride(PUBLIC_ROUTE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const header = request.headers.authorization;
    if (typeof header !== 'string') {
      throw new UnauthorizedException({ code: 'AUTHENTICATION_REQUIRED' });
    }
    const match = /^Bearer ([^\s]+)$/i.exec(header);
    if (!match) throw new UnauthorizedException({ code: 'INVALID_AUTHORIZATION_HEADER' });

    request.user = await this.authService.authenticate(match[1]);
    return true;
  }
}

class PermissionsGuard {
  constructor(reflector) {
    this.reflector = reflector;
  }

  canActivate(context) {
    const isPublic = this.reflector.getAllAndOverride(PUBLIC_ROUTE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const allowMfaEnrollment = this.reflector.getAllAndOverride(ALLOW_MFA_ENROLLMENT, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (request.user?.mfaEnrollmentRequired && !allowMfaEnrollment) {
      throw new ForbiddenException({ code: 'MFA_ENROLLMENT_REQUIRED' });
    }

    const required = this.reflector.getAllAndOverride(REQUIRED_PERMISSIONS, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required) return true;

    const granted = new Set(request.user?.permissions || []);
    if (!required.every((permission) => granted.has(permission))) {
      throw new ForbiddenException({ code: 'INSUFFICIENT_PERMISSION' });
    }
    return true;
  }
}

Inject(Reflector)(AuthenticationGuard, undefined, 0);
Inject(AuthService)(AuthenticationGuard, undefined, 1);
Injectable()(AuthenticationGuard);

Inject(Reflector)(PermissionsGuard, undefined, 0);
Injectable()(PermissionsGuard);

module.exports = { AuthenticationGuard, PermissionsGuard };
