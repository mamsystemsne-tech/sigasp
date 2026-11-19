'use strict';

const { randomUUID } = require('node:crypto');

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._:-]{1,64}$/;

function getRequestPath(request) {
  return typeof request.path === 'string' ? request.path.split('?', 1)[0] || '/' : '/';
}

function requestContextMiddleware(request, response, next) {
  const suppliedId = request.get('x-request-id');
  const requestId = suppliedId && REQUEST_ID_PATTERN.test(suppliedId) ? suppliedId : randomUUID();
  const startedAt = process.hrtime.bigint();

  request.requestId = requestId;
  response.setHeader('x-request-id', requestId);
  response.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    process.stdout.write(`${JSON.stringify({
      level: 'info',
      event: 'http.request',
      requestId,
      method: request.method,
      path: getRequestPath(request),
      statusCode: response.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
    })}\n`);
  });

  next();
}

module.exports = { requestContextMiddleware, REQUEST_ID_PATTERN, getRequestPath };
