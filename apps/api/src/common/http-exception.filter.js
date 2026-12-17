'use strict';

const { Catch, HttpException, Logger } = require('@nestjs/common');
const { getRequestPath } = require('./request-context.middleware');

const STATUS_MESSAGES = new Map([
  [400, 'Bad request'],
  [401, 'Unauthorized'],
  [403, 'Forbidden'],
  [404, 'Not found'],
  [409, 'Conflict'],
  [413, 'Payload too large'],
  [422, 'Unprocessable entity'],
  [429, 'Too many requests'],
  [503, 'Service unavailable'],
]);

const SAFE_AUTH_ERROR_CODES = new Set([
  'USER_CANNOT_DEACTIVATE_SELF',
  'MFA_REQUIRED',
  'INVALID_MFA_CODE',
  'MFA_ALREADY_ENABLED',
  'MFA_ENROLLMENT_EXPIRED',
  'MFA_ENROLLMENT_REQUIRED',
  'MFA_NOT_ENABLED',
  'MFA_RECOVERY_NOT_APPLICABLE',
  'MFA_RECOVERY_REQUEST_PENDING',
  'MFA_RECOVERY_SELF_APPROVAL',
  'MFA_RECOVERY_CASE_REFERENCE_MISMATCH',
  'MFA_RECOVERY_REQUEST_EXPIRED',
  'MFA_RECOVERY_REQUEST_NOT_PENDING',
  'MFA_RECOVERY_REQUEST_NOT_FOUND',
]);

function getErrorCode(statusCode) {
  if (statusCode === 429) return 'TOO_MANY_REQUESTS';
  if (statusCode === 503) return 'SERVICE_UNAVAILABLE';
  if (statusCode >= 500) return 'INTERNAL_SERVER_ERROR';
  if (statusCode === 400) return 'BAD_REQUEST';
  if (statusCode === 401) return 'UNAUTHORIZED';
  if (statusCode === 403) return 'FORBIDDEN';
  if (statusCode === 404) return 'NOT_FOUND';
  if (statusCode === 409) return 'CONFLICT';
  if (statusCode === 422) return 'UNPROCESSABLE_ENTITY';
  return 'HTTP_ERROR';
}

function getSafeAuthErrorCode(statusCode, exceptionBody) {
  if ((statusCode !== 401 && statusCode !== 403 && statusCode !== 404 && statusCode !== 409)
    || !exceptionBody
    || typeof exceptionBody !== 'object'
    || !SAFE_AUTH_ERROR_CODES.has(exceptionBody.code)) {
    return undefined;
  }
  return exceptionBody.code;
}

class HttpExceptionFilter {
  constructor() {
    this.logger = new Logger(HttpExceptionFilter.name);
  }

  catch(exception, host) {
    const http = host.switchToHttp();
    const request = http.getRequest();
    const response = http.getResponse();
    const isHttpException = exception instanceof HttpException;
    const statusCode = isHttpException ? exception.getStatus() : 500;
    const exceptionBody = isHttpException ? exception.getResponse() : undefined;
    const validationDetails = statusCode === 400 && exceptionBody &&
      typeof exceptionBody === 'object' && exceptionBody.code === 'VALIDATION_FAILED'
      ? exceptionBody.details
      : undefined;
    const healthDetails = statusCode === 503 && exceptionBody &&
      typeof exceptionBody === 'object' && exceptionBody.status === 'degraded' && exceptionBody.database === 'down'
      ? { status: 'degraded', database: 'down' }
      : undefined;
    const errorCode = getSafeAuthErrorCode(statusCode, exceptionBody) || getErrorCode(statusCode);

    if (statusCode >= 500) {
      const errorType = typeof exception?.constructor?.name === 'string'
        ? exception.constructor.name.replace(/[^A-Za-z0-9_]/g, '').slice(0, 60)
        : 'Error';
      const sqlState = [exception?.code, exception?.cause?.code]
        .find((value) => typeof value === 'string' && /^[0-9A-Z]{5}$/.test(value));
      this.logger.error(JSON.stringify({
        event: 'http.exception',
        requestId: request.requestId,
        statusCode,
        code: errorCode,
        errorType,
        ...(sqlState ? { sqlState } : {}),
      }));
    }

    response.status(statusCode).json({
      statusCode,
      code: errorCode,
      message: statusCode === 500 ? 'Internal server error' : (STATUS_MESSAGES.get(statusCode) || (statusCode >= 500 ? 'Service error' : 'Request failed')),
      ...(validationDetails ? { details: validationDetails } : {}),
      ...(healthDetails ? { details: healthDetails } : {}),
      requestId: request.requestId,
      path: getRequestPath(request),
      timestamp: new Date().toISOString(),
    });
  }
}

Catch()(HttpExceptionFilter);

module.exports = { HttpExceptionFilter, getErrorCode };
