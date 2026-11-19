'use strict';

const { createHash } = require('node:crypto');

function isAuthLoginRequest(context) {
  return context.getClass().name === 'AuthController'
    && context.getHandler().name === 'login';
}

function skipAuthLoginThrottling(context) {
  return !isAuthLoginRequest(context);
}

function getAuthAccountTracker(request) {
  const body = request.body || {};
  const tenantCode = typeof body.tenantCode === 'string'
    ? body.tenantCode.trim().slice(0, 80)
    : '';
  const email = typeof body.email === 'string'
    ? body.email.trim().toLowerCase().slice(0, 254)
    : '';

  if (!tenantCode || !email) return `invalid:${request.ip || 'unknown'}`;

  return createHash('sha256')
    .update(`${tenantCode}\u0000${email}`)
    .digest('hex');
}

module.exports = {
  getAuthAccountTracker,
  isAuthLoginRequest,
  skipAuthLoginThrottling,
};
