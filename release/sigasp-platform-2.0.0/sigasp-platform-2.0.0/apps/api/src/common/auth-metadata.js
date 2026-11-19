'use strict';

const { SetMetadata } = require('@nestjs/common');

const PUBLIC_ROUTE = 'sigasp:public-route';
const REQUIRED_PERMISSIONS = 'sigasp:required-permissions';
const ALLOW_MFA_ENROLLMENT = 'sigasp:allow-mfa-enrollment';

function PublicRoute() {
  return SetMetadata(PUBLIC_ROUTE, true);
}

function RequirePermissions(...permissions) {
  if (!permissions.length || permissions.some((permission) => typeof permission !== 'string')) {
    throw new TypeError('RequirePermissions requiert au moins une permission explicite.');
  }
  return SetMetadata(REQUIRED_PERMISSIONS, permissions);
}

function AllowMfaEnrollment() {
  return SetMetadata(ALLOW_MFA_ENROLLMENT, true);
}

module.exports = {
  ALLOW_MFA_ENROLLMENT,
  PUBLIC_ROUTE,
  REQUIRED_PERMISSIONS,
  AllowMfaEnrollment,
  PublicRoute,
  RequirePermissions,
};
