const {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  ServiceUnavailableException,
  UnauthorizedException,
} = require('@nestjs/common');
const { z } = require('zod');
const { HttpExceptionFilter } = require('../src/common/http-exception.filter');
const { requestContextMiddleware } = require('../src/common/request-context.middleware');
const { ZodValidationPipe } = require('../src/common/zod-validation.pipe');
const { PostgresThrottlerStorage } = require('../src/common/postgres-throttler.storage');
const {
  getAuthAccountTracker,
  skipAuthLoginThrottling,
} = require('../src/common/auth-throttling');

describe('HTTP protection primitives', () => {
  it('returns parsed and stripped data from Zod validation', async () => {
    const pipe = new ZodValidationPipe(z.object({ label: z.string().min(1) }));

    await expect(pipe.transform({ label: 'stock', extra: true })).resolves.toEqual({ label: 'stock' });
  });

  it('reports validation paths without returning submitted values', async () => {
    const pipe = new ZodValidationPipe(z.object({ password: z.string().min(12) }));

    try {
      await pipe.transform({ password: 'short-value' });
      throw new Error('Expected validation to fail');
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      expect(JSON.stringify(error.getResponse())).not.toContain('short-value');
      expect(error.getResponse().code).toBe('VALIDATION_FAILED');
    }
  });

  it('keys login account throttles by a private, normalized tenant/email identity', () => {
    const first = getAuthAccountTracker({
      ip: '192.0.2.1',
      body: { tenantCode: 'TENANT', email: 'Admin@Example.test' },
    });
    const normalized = getAuthAccountTracker({
      ip: '192.0.2.2',
      body: { tenantCode: 'TENANT', email: ' admin@example.test ' },
    });
    const otherTenant = getAuthAccountTracker({
      ip: '192.0.2.1',
      body: { tenantCode: 'OTHER', email: 'admin@example.test' },
    });

    expect(first).toBe(normalized);
    expect(first).not.toBe(otherTenant);
    expect(first).not.toContain('admin@example.test');
  });

  it('applies specialized throttles only to the Auth login handler', () => {
    const loginContext = {
      getClass: () => ({ name: 'AuthController' }),
      getHandler: () => ({ name: 'login' }),
    };
    const refreshContext = {
      getClass: () => ({ name: 'AuthController' }),
      getHandler: () => ({ name: 'refresh' }),
    };

    expect(skipAuthLoginThrottling(loginContext)).toBe(false);
    expect(skipAuthLoginThrottling(refreshContext)).toBe(true);
  });

  it('rejects invalid shared throttler parameters before querying PostgreSQL', async () => {
    const db = { raw: vi.fn() };
    const storage = new PostgresThrottlerStorage(db);

    await expect(storage.increment('key', 0, 10, 1000, 'auth-login'))
      .rejects.toThrow('Invalid shared throttler counter parameters');
    expect(db.raw).not.toHaveBeenCalled();
  });

  it('propagates shared throttler database failures', async () => {
    const failure = new Error('database unavailable');
    const storage = new PostgresThrottlerStorage({
      raw: vi.fn().mockRejectedValue(failure),
    });

    await expect(storage.increment('key', 1000, 10, 1000, 'auth-login'))
      .rejects.toBe(failure);
  });

  it('sanitizes unexpected errors in its stable response shape', () => {
    let body;
    let status;
    const filter = new HttpExceptionFilter();
    const logged = vi.spyOn(filter.logger, 'error').mockImplementation(() => {});
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({ requestId: 'req-123', path: '/api/v1/example' }),
        getResponse: () => ({
          status: (code) => { status = code; return { json: (value) => { body = value; } }; },
        }),
      }),
    };

    filter.catch(new InternalServerErrorException('db-password-do-not-leak'), host);

    expect(status).toBe(500);
    expect(body).toMatchObject({
      statusCode: 500,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Internal server error',
      requestId: 'req-123',
      path: '/api/v1/example',
    });
    expect(JSON.stringify(body)).not.toContain('db-password-do-not-leak');
    expect(JSON.parse(logged.mock.calls[0][0])).toMatchObject({
      requestId: 'req-123',
      errorType: 'InternalServerErrorException',
    });
    expect(JSON.stringify(logged.mock.calls[0][0])).not.toContain('db-password-do-not-leak');
    logged.mockRestore();
  });

  it('logs only a validated SQLSTATE for database exceptions', () => {
    const filter = new HttpExceptionFilter();
    const logged = vi.spyOn(filter.logger, 'error').mockImplementation(() => {});
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({ requestId: 'req-db', path: '/api/v1/auth/login' }),
        getResponse: () => ({ status: () => ({ json: () => {} }) }),
      }),
    };

    const error = new Error('password=must-not-be-logged');
    error.code = '23505';
    filter.catch(error, host);

    expect(JSON.parse(logged.mock.calls[0][0])).toMatchObject({ sqlState: '23505' });
    expect(logged.mock.calls[0][0]).not.toContain('must-not-be-logged');
    logged.mockRestore();
  });

  it('preserves only allowlisted MFA error codes for authentication responses', () => {
    let body;
    const filter = new HttpExceptionFilter();
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({ requestId: 'req-auth', path: '/api/v1/auth/login' }),
        getResponse: () => ({ status: () => ({ json: (value) => { body = value; } }) }),
      }),
    };

    filter.catch(new UnauthorizedException({ code: 'MFA_REQUIRED' }), host);
    expect(body.code).toBe('MFA_REQUIRED');

    filter.catch(new ConflictException({ code: 'MFA_NOT_ENABLED' }), host);
    expect(body.code).toBe('MFA_NOT_ENABLED');

    filter.catch(new ForbiddenException({ code: 'MFA_ENROLLMENT_REQUIRED' }), host);
    expect(body.code).toBe('MFA_ENROLLMENT_REQUIRED');

    filter.catch(new UnauthorizedException({ code: 'INVALID_CREDENTIALS' }), host);
    expect(body.code).toBe('UNAUTHORIZED');
  });

  it('preserves only safe database health details on 503 responses', () => {
    let body;
    const filter = new HttpExceptionFilter();
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({ requestId: 'req-health', path: '/api/v1/health' }),
        getResponse: () => ({ status: () => ({ json: (value) => { body = value; } }) }),
      }),
    };

    filter.catch(new ServiceUnavailableException({ status: 'degraded', database: 'down', connectionString: 'hidden' }), host);

    expect(body).toMatchObject({
      statusCode: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Service unavailable',
      details: { status: 'degraded', database: 'down' },
    });
    expect(JSON.stringify(body)).not.toContain('connectionString');
  });

  it('sets a safe request ID and logs a structured completion record', () => {
    let finish;
    let nextCalled = false;
    let logLine = '';
    const write = vi.spyOn(process.stdout, 'write').mockImplementation((line) => { logLine += line; return true; });
    const request = { get: () => 'bad request\r\nid', method: 'GET', path: '/api/v1/health?secret=ignored' };
    const response = {
      setHeader: vi.fn(),
      on: vi.fn((event, callback) => { if (event === 'finish') finish = callback; }),
      statusCode: 200,
    };

    try {
      requestContextMiddleware(request, response, () => { nextCalled = true; });
      finish();
    } finally {
      write.mockRestore();
    }

    expect(nextCalled).toBe(true);
    expect(request.requestId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(response.setHeader).toHaveBeenCalledWith('x-request-id', request.requestId);
    expect(JSON.parse(logLine)).toMatchObject({ event: 'http.request', requestId: request.requestId, statusCode: 200 });
    expect(logLine).not.toContain('secret=ignored');
    expect(JSON.parse(logLine).path).toBe('/api/v1/health');
  });
});
