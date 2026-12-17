require('reflect-metadata');
const knexFactory = require('knex');
const { randomBytes, randomUUID } = require('node:crypto');
const {
  generateTotpCode,
} = require('../src/modules/auth/mfa.service');
const {
  AuthService,
  hashApiKeyToken,
} = require('../src/modules/auth/auth.service');
process.env.MFA_ENCRYPTION_KEY = process.env.MFA_ENCRYPTION_KEY
  || randomBytes(32).toString('base64url');
const { Test } = require('@nestjs/testing');
const { SwaggerModule, DocumentBuilder } = require('@nestjs/swagger');
const request = require('supertest');
const migrationConfig = require('../knexfile');
const { AppModule } = require('../src/app.module');
const { HttpExceptionFilter } = require('../src/common/http-exception.filter');
const { bootstrapFirstAdmin } = require('../src/modules/auth/bootstrap-admin');
const enabled = process.env.RUN_PG_INTEGRATION === 'true';

describe.skipIf(!enabled)('PostgreSQL authentication and RBAC integration', () => {
  let migrationDb;
  let nestModule;
  let app;
  let tenantCode;
  let mfaTenantCode;
  let adminEmail;
  let mfaAdminEmail;
  let mfaAdminPassword;
  const adminPassword = randomBytes(32).toString('base64url');

  beforeAll(async () => {
    migrationDb = knexFactory(migrationConfig.test);
    await migrationDb.migrate.latest();
    tenantCode = `AUTH-${randomUUID()}`;
    adminEmail = 'admin@example.test';
    await migrationDb('tenants').insert({
      code: tenantCode,
      name: 'Authentication integration test',
    });
    await bootstrapFirstAdmin(migrationDb, {
      tenantCode,
      email: adminEmail,
      displayName: 'Tenant Admin',
      password: adminPassword,
    });
    mfaTenantCode = `MFA-${randomUUID()}`;
    mfaAdminEmail = 'mfa-admin@example.test';
    mfaAdminPassword = randomBytes(32).toString('base64url');
    await migrationDb('tenants').insert({
      code: mfaTenantCode,
      name: 'Authentication MFA integration test',
    });
    await bootstrapFirstAdmin(migrationDb, {
      tenantCode: mfaTenantCode,
      email: mfaAdminEmail,
      displayName: 'MFA Tenant Admin',
      password: mfaAdminPassword,
    });

    nestModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = nestModule.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    if (app) await app.close();
    if (migrationDb) await migrationDb.destroy();
  });

  function login(email, password = adminPassword) {
    return request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ tenantCode, email, password });
  }

  function mfaLogin(password, mfaCode) {
    return request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        tenantCode: mfaTenantCode,
        email: mfaAdminEmail,
        password,
        ...(mfaCode ? { mfaCode } : {}),
      });
  }

  it('protects routes, authenticates credentials, and returns tenant permissions', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({ status: 'ok', database: 'up' });
        expect(body.uptime).toEqual(expect.any(Number));
      });

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .expect(401);

    await login(adminEmail, randomBytes(32).toString('base64url'))
      .expect(401)
      .expect(({ body }) => expect(body.code).toBe('UNAUTHORIZED'));

    const response = await login(adminEmail).expect(200);
    expect(response.body.user).toMatchObject({
      email: adminEmail,
      roles: ['ORG_ADMIN'],
    });
    expect(response.body.user.permissions).toContain('stock:create');
    expect(response.body.refreshToken).toBeTruthy();

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${response.body.accessToken}`)
      .expect(200)
      .expect(({ body }) => expect(body.id).toBe(response.body.user.id));

    await request(app.getHttpServer())
      .get('/api/v1/auth/users')
      .query({ search: 'Tenant Admin', isActive: 'true' })
      .set('Authorization', `Bearer ${response.body.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.pagination.total).toBe(1);
        expect(body.data[0]).toMatchObject({ email: adminEmail, display_name: 'Tenant Admin', is_active: true, roles: ['ORG_ADMIN'] });
        expect(body.data[0]).not.toHaveProperty('password_hash');
      });
  });

  it('updates tenant users with optimistic concurrency and revokes sessions on deactivation', async () => {
    await migrationDb('http_rate_limit_counters').del();
    const lifecycleTenantCode = `USER-MGMT-${randomUUID()}`;
    const lifecycleAdminEmail = `admin-${randomUUID()}@example.test`;
    const lifecycleAdminPassword = randomBytes(32).toString('base64url');
    await migrationDb('tenants').insert({ code: lifecycleTenantCode, name: 'User management integration test' });
    await bootstrapFirstAdmin(migrationDb, {
      tenantCode: lifecycleTenantCode,
      email: lifecycleAdminEmail,
      displayName: 'User Management Admin',
      password: lifecycleAdminPassword,
    });
    const admin = (await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ tenantCode: lifecycleTenantCode, email: lifecycleAdminEmail, password: lifecycleAdminPassword })
      .expect(200)).body;
    const userEmail = `managed-${randomUUID()}@example.test`;
    const userPassword = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ email: userEmail, displayName: 'Compte géré', password: userPassword, role: 'STOCK_VIEWER' })
      .expect(201);
    const managed = (await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ tenantCode: lifecycleTenantCode, email: userEmail, password: userPassword })
      .expect(200)).body;
    const directoryUser = await request(app.getHttpServer())
      .get('/api/v1/auth/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .expect(200)
      .then((response) => response.body.data.find((user) => user.email === userEmail));
    expect(directoryUser.version).toBe(1);

    await request(app.getHttpServer())
      .patch(`/api/v1/auth/users/${directoryUser.id}`)
      .set('Authorization', `Bearer ${managed.accessToken}`)
      .send({ expectedVersion: 1, displayName: 'Modification interdite' })
      .expect(403);
    await request(app.getHttpServer())
      .patch(`/api/v1/auth/users/${directoryUser.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ expectedVersion: 1, displayName: 'Compte renommé' })
      .expect(200)
      .expect(({ body }) => expect(body).toMatchObject({ display_name: 'Compte renommé', version: 2 }));
    await request(app.getHttpServer())
      .patch(`/api/v1/auth/users/${directoryUser.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ expectedVersion: 1, displayName: 'Écriture perdue' })
      .expect(409);
    await request(app.getHttpServer())
      .patch(`/api/v1/auth/users/${directoryUser.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ expectedVersion: 2, isActive: false })
      .expect(200)
      .expect(({ body }) => expect(body).toMatchObject({ is_active: false, version: 3 }));
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${managed.accessToken}`)
      .expect(401);
    await request(app.getHttpServer())
      .patch(`/api/v1/auth/users/${admin.user.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ expectedVersion: 1, isActive: false })
      .expect(403)
      .expect(({ body }) => expect(body.code).toBe('USER_CANNOT_DEACTIVATE_SELF'));
    await migrationDb('http_rate_limit_counters').del();
  });

  it('enforces role permissions on Stock endpoints and isolates tenants', async () => {
    const admin = (await login(adminEmail).expect(200)).body;
    const viewerEmail = 'viewer@example.test';
    const viewerPassword = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        email: viewerEmail,
        displayName: 'Stock Viewer',
        password: viewerPassword,
        role: 'STOCK_VIEWER',
      })
      .expect(201);

    const viewer = (await login(viewerEmail, viewerPassword).expect(200)).body;
    expect(viewer.user.permissions).toContain('stock:read');
    expect(viewer.user.permissions).toContain('auth:read');
    expect(viewer.user.permissions).not.toContain('stock:create');
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(200)
      .expect(({ body }) => expect(body.id).toBe(viewer.user.id));
    await request(app.getHttpServer())
      .get('/api/v1/auth/users')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/stock/products')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/stock/locations')
      .query({ page: 1, pageSize: 100, isActive: 'true' })
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .post('/api/v1/stock/products')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .send({ sku: 'DENIED', name: 'Should not be created' })
      .expect(403);
    await request(app.getHttpServer())
      .post('/api/v1/stock/warehouses')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .send({ code: 'DENIED', name: 'Should not be created' })
      .expect(403);

    const warehouse = await request(app.getHttpServer())
      .post('/api/v1/stock/warehouses')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ code: 'AUTH-WH', name: 'Auth test warehouse' })
      .expect(201);
    const location = await request(app.getHttpServer())
      .post('/api/v1/stock/locations')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        warehouseId: warehouse.body.id,
        code: 'AUTH-A01',
        name: 'Auth test location',
      })
      .expect(201);
    await request(app.getHttpServer())
      .post('/api/v1/stock/locations')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .send({
        warehouseId: warehouse.body.id,
        code: 'DENIED',
        name: 'Should not be created',
      })
      .expect(403);

    const product = await request(app.getHttpServer())
      .post('/api/v1/stock/products')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ sku: 'AUTH-001', name: 'Tenant one product' })
      .expect(201);
    expect(product.body.sku).toBe('AUTH-001');
    await request(app.getHttpServer())
      .post('/api/v1/stock/movements')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        productId: product.body.id,
        locationId: location.body.id,
        operation: 'IN',
        quantity: 3,
        reason: 'Opening stock',
        idempotencyKey: randomUUID(),
      })
      .expect(201);
    await request(app.getHttpServer())
      .get(`/api/v1/stock/products/${product.body.id}/balance`)
      .query({ locationId: location.body.id })
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(200)
      .expect(({ body }) => expect(body).toEqual({
        productId: product.body.id,
        locationId: location.body.id,
        balance: 3,
      }));

    const otherTenantCode = `AUTH-OTHER-${randomUUID()}`;
    const otherAdminPassword = randomBytes(32).toString('base64url');
    await migrationDb('tenants').insert({ code: otherTenantCode, name: 'Other tenant' });
    await bootstrapFirstAdmin(migrationDb, {
      tenantCode: otherTenantCode,
      email: 'other-admin@example.test',
      displayName: 'Other Admin',
      password: otherAdminPassword,
    });
    const otherLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        tenantCode: otherTenantCode,
        email: 'other-admin@example.test',
        password: otherAdminPassword,
      })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/stock/products')
      .set('Authorization', `Bearer ${otherLogin.body.accessToken}`)
      .send({ sku: 'OTHER-SECRET', name: 'Other tenant product' })
      .expect(201);

    await request(app.getHttpServer())
      .get('/api/v1/stock/products')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.items.map((item) => item.id)).toContain(product.body.id);
        expect(body.items.some((item) => item.sku === 'OTHER-SECRET')).toBe(false);
      });
  });

  it('protects transfer creation, execution, cancellation, and reads by permission', async () => {
    const admin = (await login(adminEmail).expect(200)).body;
    const viewerEmail = `transfer-viewer-${randomUUID()}@example.test`;
    const viewerPassword = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        email: viewerEmail,
        displayName: 'Transfer Viewer',
        password: viewerPassword,
        role: 'STOCK_VIEWER',
      })
      .expect(201);
    const viewer = (await login(viewerEmail, viewerPassword).expect(200)).body;

    await request(app.getHttpServer())
      .get('/api/v1/transfers')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .post('/api/v1/transfers')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .send({})
      .expect(403);

    const warehouse = await request(app.getHttpServer())
      .post('/api/v1/stock/warehouses')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ code: `TRANSFER-${randomUUID()}`, name: 'Transfer test warehouse' })
      .expect(201);
    const source = await request(app.getHttpServer())
      .post('/api/v1/stock/locations')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        warehouseId: warehouse.body.id,
        code: 'SOURCE',
        name: 'Transfer source',
      })
      .expect(201);
    const destination = await request(app.getHttpServer())
      .post('/api/v1/stock/locations')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        warehouseId: warehouse.body.id,
        code: 'DESTINATION',
        name: 'Transfer destination',
      })
      .expect(201);
    const product = await request(app.getHttpServer())
      .post('/api/v1/stock/products')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ sku: `TRANSFER-${randomUUID()}`, name: 'Transfer test product' })
      .expect(201);
    await request(app.getHttpServer())
      .post('/api/v1/stock/movements')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        productId: product.body.id,
        locationId: source.body.id,
        operation: 'IN',
        quantity: 4,
        reason: 'Opening transfer test stock',
        idempotencyKey: randomUUID(),
      })
      .expect(201);

    const transferPayload = {
      sourceLocationId: source.body.id,
      destinationLocationId: destination.body.id,
      reason: 'HTTP transfer test',
      idempotencyKey: randomUUID(),
      lines: [{ productId: product.body.id, quantity: 2 }],
    };
    const transfer = await request(app.getHttpServer())
      .post('/api/v1/transfers')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send(transferPayload)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/transfers/${transfer.body.id}/execute`)
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get(`/api/v1/transfers/${transfer.body.id}`)
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(200)
      .expect(({ body }) => expect(body.id).toBe(transfer.body.id));

    await request(app.getHttpServer())
      .post(`/api/v1/transfers/${transfer.body.id}/execute`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .expect(201)
      .expect(({ body }) => expect(body.status).toBe('completed'));

    const pending = await request(app.getHttpServer())
      .post('/api/v1/transfers')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ ...transferPayload, idempotencyKey: randomUUID() })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/transfers/${pending.body.id}/cancel`)
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .post(`/api/v1/transfers/${pending.body.id}/cancel`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .expect(201)
      .expect(({ body }) => expect(body.status).toBe('cancelled'));
  });

  it('protects Procurement routes with procurement-specific permissions', async () => {
    const admin = (await login(adminEmail).expect(200)).body;
    const managerEmail = `procurement-manager-${randomUUID()}@example.test`;
    const managerPassword = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        email: managerEmail,
        displayName: 'Procurement Manager',
        password: managerPassword,
        role: 'PROCUREMENT_MANAGER',
      })
      .expect(201);
    const manager = (await login(managerEmail, managerPassword).expect(200)).body;
    expect(manager.user.permissions).toContain('procurement:read');
    expect(manager.user.permissions).toContain('procurement:award');
    expect(manager.user.permissions).toContain('procurement:orders:read');
    expect(manager.user.permissions).toContain('procurement:invoices:create');
    const supplierCode = `HTTP-${randomUUID()}`.toUpperCase();
    await request(app.getHttpServer())
      .post('/api/v1/procurement/suppliers')
      .set('Authorization', `Bearer ${manager.accessToken}`)
      .send({
        code: supplierCode,
        name: 'Fournisseur HTTP',
      })
      .expect(201);
    await request(app.getHttpServer())
      .get(`/api/v1/procurement/suppliers?page=1&pageSize=25&active=true&search=${supplierCode}`)
      .set('Authorization', `Bearer ${manager.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.items).toEqual(expect.arrayContaining([
          expect.objectContaining({ code: supplierCode, isActive: true }),
        ]));
      });
    await request(app.getHttpServer())
      .get('/api/v1/procurement/orders')
      .set('Authorization', `Bearer ${manager.accessToken}`)
      .expect(200)
      .expect(({ body }) => expect(body.items).toEqual([]));
    await request(app.getHttpServer())
      .post('/api/v1/procurement/invoices')
      .set('Authorization', `Bearer ${manager.accessToken}`)
      .send({})
      .expect(400);

    const viewerEmail = `procurement-viewer-${randomUUID()}@example.test`;
    const viewerPassword = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        email: viewerEmail,
        displayName: 'Procurement Viewer',
        password: viewerPassword,
        role: 'STOCK_VIEWER',
      })
      .expect(201);
    const viewer = (await login(viewerEmail, viewerPassword).expect(200)).body;
    await request(app.getHttpServer())
      .get('/api/v1/procurement/suppliers')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .post('/api/v1/procurement/requests')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .send({})
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/procurement/orders')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/procurement/invoices')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(403);
  });

  it('protects Offline device management and checks each synchronized domain permission', async () => {
    const admin = (await login(adminEmail).expect(200)).body;
    const deviceId = randomUUID();
    await request(app.getHttpServer())
      .post('/api/v1/offline/devices')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        deviceId,
        name: 'Offline HTTP client',
        platform: 'web',
        clientVersion: '1.0.0',
      })
      .expect(201);
    await request(app.getHttpServer())
      .get('/api/v1/offline/devices')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .expect(200)
      .expect(({ body }) => expect(body.some((device) => device.id === deviceId)).toBe(true));

    const managerEmail = `offline-procurement-${randomUUID()}@example.test`;
    const managerPassword = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        email: managerEmail,
        displayName: 'Offline Procurement Manager',
        password: managerPassword,
        role: 'PROCUREMENT_MANAGER',
      })
      .expect(201);
    const manager = (await login(managerEmail, managerPassword).expect(200)).body;
    expect(manager.user.permissions).toContain('offline:sync');
    await request(app.getHttpServer())
      .post('/api/v1/offline/sync')
      .set('Authorization', `Bearer ${manager.accessToken}`)
      .send({
        batchId: randomUUID(),
        deviceId: randomUUID(),
        clientVersion: '1.0.0',
        operations: [{
          operationId: randomUUID(),
          sequence: 1,
          commandType: 'stock.movement.record',
          payload: {},
        }],
      })
      .expect(403)
      .expect(({ body }) => expect(body.code).toBe('FORBIDDEN'));

    const viewerEmail = `offline-viewer-${randomUUID()}@example.test`;
    const viewerPassword = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        email: viewerEmail,
        displayName: 'Offline Viewer',
        password: viewerPassword,
        role: 'STOCK_VIEWER',
      })
      .expect(201);
    const viewer = (await login(viewerEmail, viewerPassword).expect(200)).body;
    await request(app.getHttpServer())
      .get('/api/v1/offline/devices')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(403);
  });

  it('protects Finance budgets, journals, and payments with Finance RBAC', async () => {
    const admin = (await login(adminEmail).expect(200)).body;
    const managerEmail = `finance-manager-${randomUUID()}@example.test`;
    const managerPassword = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        email: managerEmail,
        displayName: 'Finance Manager',
        password: managerPassword,
        role: 'FINANCE_MANAGER',
      })
      .expect(201);
    const manager = (await login(managerEmail, managerPassword).expect(200)).body;
    expect(manager.user.permissions).toContain('finance:payments:create');
    expect(manager.user.permissions).toContain('finance:budgets:create');

    const cash = await request(app.getHttpServer())
      .post('/api/v1/finance/accounts')
      .set('Authorization', `Bearer ${manager.accessToken}`)
      .send({
        code: `CASH-${randomUUID().slice(0, 8)}`,
        name: 'Caisse Finance',
        accountType: 'asset',
      })
      .expect(201);
    const expense = await request(app.getHttpServer())
      .post('/api/v1/finance/accounts')
      .set('Authorization', `Bearer ${manager.accessToken}`)
      .send({
        code: `EXP-${randomUUID().slice(0, 8)}`,
        name: 'Charge Finance',
        accountType: 'expense',
      })
      .expect(201);
    await request(app.getHttpServer())
      .post('/api/v1/finance/journals')
      .set('Authorization', `Bearer ${manager.accessToken}`)
      .send({
        transactionDate: '2026-11-14',
        currency: 'EUR',
        description: 'Écriture équilibrée HTTP',
        idempotencyKey: randomUUID(),
        lines: [
          { accountId: expense.body.id, debit: '7.25' },
          { accountId: cash.body.id, credit: '7.25' },
        ],
      })
      .expect(201)
      .expect(({ body }) => expect(body.status).toBe('posted'));
    const budget = await request(app.getHttpServer())
      .post('/api/v1/finance/budgets')
      .set('Authorization', `Bearer ${manager.accessToken}`)
      .send({
        code: `BUDGET-${randomUUID().slice(0, 8)}`,
        name: 'Budget Finance',
        accountId: expense.body.id,
        periodStart: '2026-01-01',
        periodEnd: '2026-12-31',
        amount: '50.00',
      })
      .expect(201);
    const payment = await request(app.getHttpServer())
      .post('/api/v1/finance/payments')
      .set('Authorization', `Bearer ${manager.accessToken}`)
      .send({
        direction: 'outgoing',
        paidOn: '2026-11-14',
        currency: 'EUR',
        amount: '20.00',
        description: 'Paiement Finance HTTP',
        cashAccountId: cash.body.id,
        counterAccountId: expense.body.id,
        budgetId: budget.body.id,
        idempotencyKey: randomUUID(),
      })
      .expect(201);
    expect(payment.body.status).toBe('posted');

    const viewerEmail = `finance-viewer-${randomUUID()}@example.test`;
    const viewerPassword = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        email: viewerEmail,
        displayName: 'Finance Viewer',
        password: viewerPassword,
        role: 'FINANCE_VIEWER',
      })
      .expect(201);
    const viewer = (await login(viewerEmail, viewerPassword).expect(200)).body;
    expect(viewer.user.permissions).toContain('finance:payments:read');
    expect(viewer.user.permissions).not.toContain('finance:payments:create');
    await request(app.getHttpServer())
      .get('/api/v1/finance/accounts')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/finance/payments')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .post('/api/v1/finance/journals')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .send({})
      .expect(403);
    await request(app.getHttpServer())
      .post('/api/v1/finance/payments')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .send({})
      .expect(403);
  });

  it('creates and transitions tenant-scoped approval workflows by role', async () => {
    const admin = (await login(adminEmail).expect(200)).body;
    const managerEmail = `workflow-manager-${randomUUID()}@example.test`;
    const managerPassword = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        email: managerEmail,
        displayName: 'Workflow Manager',
        password: managerPassword,
        role: 'WORKFLOW_MANAGER',
      })
      .expect(201);
    const manager = (await login(managerEmail, managerPassword).expect(200)).body;
    expect(manager.user.permissions).toContain('workflow:approve');
    expect(manager.user.permissions).toContain('workflow:assign');
    expect(manager.user.permissions).toContain('workflow:delegate');

    const viewerEmail = `workflow-viewer-${randomUUID()}@example.test`;
    const viewerPassword = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        email: viewerEmail,
        displayName: 'Workflow Read Denied',
        password: viewerPassword,
        role: 'STOCK_VIEWER',
      })
      .expect(201);
    const viewer = (await login(viewerEmail, viewerPassword).expect(200)).body;
    expect(viewer.user.permissions).not.toContain('workflow:read');
    await request(app.getHttpServer())
      .get('/api/v1/workflows/overdue')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(403)
      .expect(({ body }) => expect(body.code).toBe('FORBIDDEN'));

    const delegateEmail = `workflow-delegate-${randomUUID()}@example.test`;
    const delegatePassword = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        email: delegateEmail,
        displayName: 'Workflow Delegate',
        password: delegatePassword,
        role: 'WORKFLOW_MANAGER',
      })
      .expect(201);
    const delegate = (await login(delegateEmail, delegatePassword).expect(200)).body;

    const definition = await request(app.getHttpServer())
      .post('/api/v1/workflows/definitions')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        code: `APPROVAL-${randomUUID()}`,
        name: 'Approval test',
        subjectType: 'invoice',
        initialState: 'pending',
        transitions: [{
          fromState: 'pending',
          toState: 'approved',
          requiredPermission: 'workflow:approve',
          requiresDifferentActor: true,
        }],
      })
      .expect(201);
    await request(app.getHttpServer())
      .get('/api/v1/workflows/definitions')
      .set('Authorization', `Bearer ${manager.accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/workflows/instances')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        definitionId: definition.body.id,
        subjectType: 'stock_transfer',
        subjectId: randomUUID(),
        idempotencyKey: randomUUID(),
      })
      .expect(403)
      .expect(({ body }) => expect(body.code).toBe('FORBIDDEN'));

    const instance = await request(app.getHttpServer())
      .post('/api/v1/workflows/instances')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        definitionId: definition.body.id,
        subjectType: 'invoice',
        subjectId: randomUUID(),
        idempotencyKey: randomUUID(),
      })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/workflows/instances/${instance.body.id}/transitions`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        toState: 'approved',
        reason: 'Self approval attempt',
        idempotencyKey: randomUUID(),
      })
      .expect(403)
      .expect(({ body }) => expect(body.code).toBe('FORBIDDEN'));
    const dueAt = new Date(Date.now() - 60000).toISOString();
    const assignment = await request(app.getHttpServer())
      .post(`/api/v1/workflows/instances/${instance.body.id}/assignments`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        assigneeUserId: delegate.user.id,
        reason: 'Affectation du responsable de l’étape',
        idempotencyKey: randomUUID(),
        dueAt,
      })
      .expect(201);
    expect(assignment.body.currentAssignment.assigneeUserId).toBe(delegate.user.id);
    expect(assignment.body.currentAssignment.deadlineAt).toBe(dueAt);
    await request(app.getHttpServer())
      .get('/api/v1/workflows/overdue')
      .set('Authorization', `Bearer ${manager.accessToken}`)
      .expect(200)
      .expect(({ body }) => expect(body).toEqual(expect.arrayContaining([
        expect.objectContaining({
          instanceId: instance.body.id,
          assigneeUserId: delegate.user.id,
        }),
      ])));

    const delegation = await request(app.getHttpServer())
      .post(`/api/v1/workflows/instances/${instance.body.id}/assignments/delegate`)
      .set('Authorization', `Bearer ${delegate.accessToken}`)
      .send({
        assigneeUserId: manager.user.id,
        reason: 'Délégation par le responsable courant',
        idempotencyKey: randomUUID(),
      })
      .expect(201);
    expect(delegation.body.currentAssignment.assigneeUserId).toBe(manager.user.id);
    expect(delegation.body.currentAssignment.deadlineAt).toBe(dueAt);

    await request(app.getHttpServer())
      .post(`/api/v1/workflows/instances/${instance.body.id}/transitions`)
      .set('Authorization', `Bearer ${delegate.accessToken}`)
      .send({
        toState: 'approved',
        reason: 'Refus de l’ancien responsable',
        idempotencyKey: randomUUID(),
      })
      .expect(403)
      .expect(({ body }) => expect(body.code).toBe('FORBIDDEN'));

    await request(app.getHttpServer())
      .post(`/api/v1/workflows/instances/${instance.body.id}/transitions`)
      .set('Authorization', `Bearer ${manager.accessToken}`)
      .send({
        toState: 'approved',
        reason: 'Reviewed by a different actor',
        idempotencyKey: randomUUID(),
      })
      .expect(201)
      .expect(({ body }) => expect(body.state).toBe('approved'));
    await request(app.getHttpServer())
      .get('/api/v1/workflows/overdue')
      .set('Authorization', `Bearer ${manager.accessToken}`)
      .expect(200)
      .expect(({ body }) => expect(body).not.toEqual(expect.arrayContaining([
        expect.objectContaining({ instanceId: instance.body.id }),
      ])));
  });

  it('protects Lot creation, reads, balances, and recalls with Lot permissions', async () => {
    const admin = (await login(adminEmail).expect(200)).body;
    const product = await request(app.getHttpServer())
      .post('/api/v1/stock/products')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        sku: `LOT-${randomUUID()}`,
        name: 'Produit d’intégration lots',
        lotTrackingEnabled: true,
        expiryTrackingEnabled: true,
      })
      .expect(201);
    const lot = await request(app.getHttpServer())
      .post('/api/v1/lots')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        productId: product.body.id,
        lotNumber: 'HTTP-LOT',
        expiresOn: '2035-01-01',
        idempotencyKey: randomUUID(),
      })
      .expect(201);
    await request(app.getHttpServer())
      .get('/api/v1/lots')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .expect(200)
      .expect(({ body }) => expect(body.items.some((item) => item.id === lot.body.id)).toBe(true));
    await request(app.getHttpServer())
      .get(`/api/v1/lots/${lot.body.id}/balance`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .expect(200)
      .expect(({ body }) => expect(body.balance).toBe(0));
    await request(app.getHttpServer())
      .post(`/api/v1/lots/${lot.body.id}/recall`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ reason: 'Rappel HTTP' })
      .expect(201)
      .expect(({ body }) => expect(body.status).toBe('recalled'));

    const viewerPassword = randomBytes(32).toString('base64url');
    const viewerEmail = `lot-viewer-${randomUUID()}@example.test`;
    await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        email: viewerEmail,
        displayName: 'Lot Viewer',
        password: viewerPassword,
        role: 'STOCK_VIEWER',
      })
      .expect(201);
    const viewer = (await login(viewerEmail, viewerPassword).expect(200)).body;
    expect(viewer.user.permissions).toContain('lots:read');
    expect(viewer.user.permissions).not.toContain('lots:create');
    await request(app.getHttpServer())
      .get('/api/v1/lots')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .post('/api/v1/lots')
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .send({
        productId: product.body.id,
        lotNumber: 'DENIED-LOT',
        idempotencyKey: randomUUID(),
      })
      .expect(403)
      .expect(({ body }) => expect(body.code).toBe('FORBIDDEN'));
    await request(app.getHttpServer())
      .post(`/api/v1/lots/${lot.body.id}/recall`)
      .set('Authorization', `Bearer ${viewer.accessToken}`)
      .send({ reason: 'Unauthorized recall' })
      .expect(403);
  });

  it('rotates refresh tokens and revokes sessions on replay or logout', async () => {
    const initial = (await login(adminEmail).expect(200)).body;
    const refreshed = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: initial.refreshToken })
      .expect(200);

    expect(refreshed.body.refreshToken).not.toBe(initial.refreshToken);
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: initial.refreshToken })
      .expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${refreshed.body.accessToken}`)
      .expect(401);

    const logoutSession = (await login(adminEmail).expect(200)).body;
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .send({ refreshToken: logoutSession.refreshToken })
      .expect(200)
      .expect(({ body }) => expect(body.loggedOut).toBe(true));
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${logoutSession.accessToken}`)
      .expect(401);
  });

  it('enrolls TOTP, consumes recovery codes once, prevents replay, and revokes sessions on disable', async () => {
    const initialLogin = await mfaLogin(mfaAdminPassword).expect(200);
    const enrollment = await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enrollment')
      .set('Authorization', `Bearer ${initialLogin.body.accessToken}`)
      .send({ password: mfaAdminPassword })
      .expect(200);

    expect(enrollment.body.provisioningUri).toContain('otpauth://totp/');
    expect(enrollment.body.secret).toMatch(/^[A-Z2-7]+$/);
    const factor = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [initialLogin.body.user.tenantId]);
      return trx('auth_mfa')
        .where({ tenant_id: initialLogin.body.user.tenantId, user_id: initialLogin.body.user.id })
        .first();
    });
    expect(factor.secret_ciphertext).not.toBe(enrollment.body.secret);
    expect(factor.secret_tag).toBeTruthy();

    await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enable')
      .set('Authorization', `Bearer ${initialLogin.body.accessToken}`)
      .send({ code: '000000' })
      .expect(401);

    const enrollmentStep = Math.floor(Date.now() / 30_000);
    const enabled = await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enable')
      .set('Authorization', `Bearer ${initialLogin.body.accessToken}`)
      .send({ code: generateTotpCode(enrollment.body.secret, enrollmentStep) })
      .expect(200);
    expect(enabled.body.enabled).toBe(true);
    expect(enabled.body.recoveryCodes).toHaveLength(10);

    await mfaLogin(mfaAdminPassword)
      .expect(401)
      .expect(({ body }) => expect(body.code).toBe('MFA_REQUIRED'));
    await mfaLogin(mfaAdminPassword, '000000')
      .expect(401)
      .expect(({ body }) => expect(body.code).toBe('INVALID_MFA_CODE'));

    const nextStepAt = (enrollmentStep + 1) * 30_000;
    if (Date.now() < nextStepAt) {
      await new Promise((resolve) => setTimeout(resolve, nextStepAt - Date.now() + 20));
    }
    const loginCode = generateTotpCode(
      enrollment.body.secret,
      Math.floor(Date.now() / 30_000),
    );
    const totpLogin = await mfaLogin(mfaAdminPassword, loginCode).expect(200);
    await mfaLogin(mfaAdminPassword, loginCode)
      .expect(401)
      .expect(({ body }) => expect(body.code).toBe('INVALID_MFA_CODE'));

    const recoveryCode = enabled.body.recoveryCodes[0];
    const recoveryLogin = await mfaLogin(mfaAdminPassword, recoveryCode).expect(200);
    await mfaLogin(mfaAdminPassword, recoveryCode)
      .expect(401)
      .expect(({ body }) => expect(body.code).toBe('INVALID_MFA_CODE'));

    await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/disable')
      .set('Authorization', `Bearer ${recoveryLogin.body.accessToken}`)
      .send({
        password: mfaAdminPassword,
        code: enabled.body.recoveryCodes[1],
      })
      .expect(200)
      .expect(({ body }) => expect(body).toMatchObject({
        disabled: true,
        sessionsRevoked: true,
      }));
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${totpLogin.body.accessToken}`)
      .expect(401);
    await mfaLogin(mfaAdminPassword).expect(200);

    const policyAdmin = (await mfaLogin(mfaAdminPassword).expect(200)).body;
    const viewerEmail = `mfa-viewer-${randomUUID()}@example.test`;
    const viewerPassword = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${policyAdmin.accessToken}`)
      .send({
        email: viewerEmail,
        displayName: 'MFA Policy Viewer',
        password: viewerPassword,
        role: 'STOCK_VIEWER',
      })
      .expect(201);
    const viewerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        tenantCode: mfaTenantCode,
        email: viewerEmail,
        password: viewerPassword,
      })
      .expect(200);
    expect(viewerLogin.body.mfaEnrollmentRequired).toBe(false);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${viewerLogin.body.accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .put('/api/v1/auth/mfa/policy')
      .set('Authorization', `Bearer ${policyAdmin.accessToken}`)
      .send({ requiredRoles: ['ORG_ADMIN'] })
      .expect(200)
      .expect(({ body }) => expect(body.requiredRoles).toEqual(['ORG_ADMIN']));
    await request(app.getHttpServer())
      .put('/api/v1/auth/mfa/policy')
      .set('Authorization', `Bearer ${policyAdmin.accessToken}`)
      .send({ requiredRoles: ['STOCK_MANAGER'] })
      .expect(403)
      .expect(({ body }) => expect(body.code).toBe('MFA_ENROLLMENT_REQUIRED'));

    const restrictedLogin = await mfaLogin(mfaAdminPassword).expect(200);
    expect(restrictedLogin.body.mfaEnrollmentRequired).toBe(true);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${restrictedLogin.body.accessToken}`)
      .expect(403)
      .expect(({ body }) => expect(body.code).toBe('MFA_ENROLLMENT_REQUIRED'));

    const requiredEnrollment = await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enrollment')
      .set('Authorization', `Bearer ${restrictedLogin.body.accessToken}`)
      .send({ password: mfaAdminPassword })
      .expect(200);
    const requiredCode = generateTotpCode(
      requiredEnrollment.body.secret,
      Math.floor(Date.now() / 30_000),
    );
    await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enable')
      .set('Authorization', `Bearer ${restrictedLogin.body.accessToken}`)
      .send({ code: requiredCode })
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${restrictedLogin.body.accessToken}`)
      .expect(200);

    const auditActions = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [initialLogin.body.user.tenantId]);
      return trx('audit_logs')
        .where({ tenant_id: initialLogin.body.user.tenantId })
        .whereIn('action', [
          'auth.mfa.enrollment.started',
          'auth.mfa.enabled',
          'auth.mfa.recovery_code.used',
          'auth.mfa.disabled',
          'auth.mfa.policy.updated',
        ])
        .pluck('action');
    });
    expect(auditActions).toEqual(expect.arrayContaining([
      'auth.mfa.enrollment.started',
      'auth.mfa.enabled',
      'auth.mfa.recovery_code.used',
      'auth.mfa.disabled',
      'auth.mfa.policy.updated',
    ]));
  }, 45_000);

  it('limits repeated login attempts for a tenant account', async () => {
    const throttledEmail = `throttled-${randomUUID()}@example.test`;
    for (let attempt = 0; attempt < 12; attempt += 1) {
      await login(throttledEmail, randomBytes(32).toString('base64url'))
        .expect(401);
    }

    await login(throttledEmail, randomBytes(32).toString('base64url'))
      .expect(429)
      .expect(({ body, headers }) => {
        expect(body.code).toBe('TOO_MANY_REQUESTS');
        expect(headers['retry-after-auth-login-account']).toBeTruthy();
      });
  });

  it('issues one-use password recovery, revokes sessions, and rejects token replay', async () => {
    const issuer = await login(adminEmail).expect(200);
    const recoveryEmail = `recovery-${randomUUID()}@example.test`;
    const originalPassword = randomBytes(32).toString('base64url');
    const targetUser = await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${issuer.body.accessToken}`)
      .send({
        email: recoveryEmail,
        displayName: 'Recovery Test User',
        password: originalPassword,
        role: 'STOCK_VIEWER',
      })
      .expect(201);
    const originalLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ tenantCode, email: recoveryEmail, password: originalPassword })
      .expect(200);
    const issued = await request(app.getHttpServer())
      .post('/api/v1/auth/users/password-recovery')
      .set('Authorization', `Bearer ${issuer.body.accessToken}`)
      .send({ email: recoveryEmail, currentPassword: adminPassword })
      .expect(200);
    expect(issued.body.recoveryToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(new Date(issued.body.expiresAt).getTime()).toBeGreaterThan(Date.now());

    const storedToken = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [originalLogin.body.user.tenantId]);
      return trx('auth_password_recovery_tokens')
        .where({
          tenant_id: originalLogin.body.user.tenantId,
          user_id: targetUser.body.id,
        })
        .first('token_hash');
    });
    expect(storedToken.token_hash).toMatch(/^[a-f0-9]{64}$/);
    expect(storedToken.token_hash).not.toBe(issued.body.recoveryToken);

    const replacementPassword = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .post('/api/v1/auth/password-recovery/complete')
      .send({
        tenantCode,
        email: recoveryEmail,
        recoveryToken: issued.body.recoveryToken,
        password: replacementPassword,
      })
      .expect(200)
      .expect(({ body }) => expect(body).toMatchObject({
        recovered: true,
        sessionsRevoked: true,
      }));

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${originalLogin.body.accessToken}`)
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ tenantCode, email: recoveryEmail, password: originalPassword })
      .expect(401);
    const replacementLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ tenantCode, email: recoveryEmail, password: replacementPassword })
      .expect(200);
    await request(app.getHttpServer())
      .post('/api/v1/auth/password-recovery/complete')
      .send({
        tenantCode,
        email: recoveryEmail,
        recoveryToken: issued.body.recoveryToken,
        password: randomBytes(32).toString('base64url'),
      })
      .expect(401);
    expect(replacementLogin.body.accessToken).toBeTruthy();

    const expiredToken = await request(app.getHttpServer())
      .post('/api/v1/auth/users/password-recovery')
      .set('Authorization', `Bearer ${issuer.body.accessToken}`)
      .send({ email: recoveryEmail, currentPassword: adminPassword })
      .expect(200);
    await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [originalLogin.body.user.tenantId]);
      await trx('auth_password_recovery_tokens')
        .where({
          tenant_id: originalLogin.body.user.tenantId,
          user_id: targetUser.body.id,
        })
        .update({
          created_at: trx.raw("now() - interval '1 minute'"),
          expires_at: trx.raw("now() - interval '1 second'"),
        });
    });
    await request(app.getHttpServer())
      .post('/api/v1/auth/password-recovery/complete')
      .send({
        tenantCode,
        email: recoveryEmail,
        recoveryToken: expiredToken.body.recoveryToken,
        password: randomBytes(32).toString('base64url'),
      })
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ tenantCode, email: recoveryEmail, password: replacementPassword })
      .expect(200);
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/password-recovery/complete')
        .send({
          tenantCode,
          email: recoveryEmail,
          recoveryToken: randomBytes(32).toString('base64url'),
          password: randomBytes(32).toString('base64url'),
        })
        .expect(401);
    }
    await request(app.getHttpServer())
      .post('/api/v1/auth/password-recovery/complete')
      .send({
        tenantCode,
        email: recoveryEmail,
        recoveryToken: randomBytes(32).toString('base64url'),
        password: randomBytes(32).toString('base64url'),
      })
      .expect(429);

    const auditActions = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [originalLogin.body.user.tenantId]);
      return trx('audit_logs')
        .where({ tenant_id: originalLogin.body.user.tenantId })
        .whereIn('action', [
          'auth.password.recovery.issued',
          'auth.password.recovery.completed',
        ])
        .pluck('action');
    });
    expect(auditActions).toEqual(expect.arrayContaining([
      'auth.password.recovery.issued',
      'auth.password.recovery.completed',
    ]));
  });

  it('requires a distinct MFA-enabled admin to approve an operator factor recovery', async () => {
    const recoveryTenantCode = `MFA-RECOVERY-${randomUUID()}`;
    const recoveryAdminEmail = `recovery-admin-${randomUUID()}@example.test`;
    const recoveryAdminPassword = randomBytes(32).toString('base64url');
    await migrationDb('tenants').insert({
      code: recoveryTenantCode,
      name: 'MFA recovery integration test',
    });
    await bootstrapFirstAdmin(migrationDb, {
      tenantCode: recoveryTenantCode,
      email: recoveryAdminEmail,
      displayName: 'MFA Recovery Admin',
      password: recoveryAdminPassword,
    });
    const actor = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        tenantCode: recoveryTenantCode,
        email: recoveryAdminEmail,
        password: recoveryAdminPassword,
      })
      .expect(200);
    const targetEmail = `mfa-recovery-${randomUUID()}@example.test`;
    const targetPassword = randomBytes(32).toString('base64url');
    const target = await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({
        email: targetEmail,
        displayName: 'MFA Recovery Target',
        password: targetPassword,
        role: 'ORG_ADMIN',
      })
      .expect(201);
    const targetLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        tenantCode: recoveryTenantCode,
        email: targetEmail,
        password: targetPassword,
      })
      .expect(200);
    const targetEnrollment = await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enrollment')
      .set('Authorization', `Bearer ${targetLogin.body.accessToken}`)
      .send({ password: targetPassword })
      .expect(200);
    const targetMfaEnabled = await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enable')
      .set('Authorization', `Bearer ${targetLogin.body.accessToken}`)
      .send({
        code: generateTotpCode(
          targetEnrollment.body.secret,
          Math.floor(Date.now() / 30_000),
        ),
      })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/auth/users/${target.body.id}/mfa/recovery-requests`)
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({
        currentPassword: recoveryAdminPassword,
        caseReference: 'SEC-41',
        mfaCode: '000000',
      })
      .expect(403)
      .expect(({ body }) => expect(body.code).toBe('MFA_REQUIRED'));

    const actorEnrollment = await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enrollment')
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({ password: recoveryAdminPassword })
      .expect(200);
    const actorMfaEnabled = await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enable')
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({
        code: generateTotpCode(
          actorEnrollment.body.secret,
          Math.floor(Date.now() / 30_000),
        ),
      })
      .expect(200);
    await request(app.getHttpServer())
      .put('/api/v1/auth/mfa/policy')
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({ requiredRoles: ['ORG_ADMIN'] })
      .expect(200);
    const targetApiKey = await request(app.getHttpServer())
      .post('/api/v1/auth/api-keys')
      .set('Authorization', `Bearer ${targetLogin.body.accessToken}`)
      .send({
        name: 'Target recovery test key',
        permissions: ['stock:read'],
        currentPassword: targetPassword,
        mfaCode: targetMfaEnabled.body.recoveryCodes[0],
      })
      .expect(201);
    const approverEmail = `recovery-approver-${randomUUID()}@example.test`;
    const approverPassword = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({
        email: approverEmail,
        displayName: 'MFA Recovery Approver',
        password: approverPassword,
        role: 'ORG_ADMIN',
      })
      .expect(201);
    const approverLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        tenantCode: recoveryTenantCode,
        email: approverEmail,
        password: approverPassword,
      })
      .expect(200);
    const approverEnrollment = await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enrollment')
      .set('Authorization', `Bearer ${approverLogin.body.accessToken}`)
      .send({ password: approverPassword })
      .expect(200);
    const approverMfaEnabled = await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enable')
      .set('Authorization', `Bearer ${approverLogin.body.accessToken}`)
      .send({
        code: generateTotpCode(
          approverEnrollment.body.secret,
          Math.floor(Date.now() / 30_000),
        ),
      })
      .expect(200);

    const optionalEmail = `optional-mfa-${randomUUID()}@example.test`;
    const optionalPassword = randomBytes(32).toString('base64url');
    const optionalUser = await request(app.getHttpServer())
      .post('/api/v1/auth/users')
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({
        email: optionalEmail,
        displayName: 'Optional MFA User',
        password: optionalPassword,
        role: 'STOCK_VIEWER',
      })
      .expect(201);
    const optionalLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ tenantCode: recoveryTenantCode, email: optionalEmail, password: optionalPassword })
      .expect(200);
    const optionalEnrollment = await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enrollment')
      .set('Authorization', `Bearer ${optionalLogin.body.accessToken}`)
      .send({ password: optionalPassword })
      .expect(200);
    await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enable')
      .set('Authorization', `Bearer ${optionalLogin.body.accessToken}`)
      .send({
        code: generateTotpCode(
          optionalEnrollment.body.secret,
          Math.floor(Date.now() / 30_000),
        ),
      })
      .expect(200);
    await request(app.getHttpServer())
      .post(`/api/v1/auth/users/${optionalUser.body.id}/mfa/recovery-requests`)
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({
        currentPassword: recoveryAdminPassword,
        caseReference: 'SEC-43',
        mfaCode: actorMfaEnabled.body.recoveryCodes[0],
      })
      .expect(409)
      .expect(({ body }) => expect(body.code).toBe('MFA_RECOVERY_NOT_APPLICABLE'));
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ tenantCode: recoveryTenantCode, email: optionalEmail, password: optionalPassword })
      .expect(401)
      .expect(({ body }) => expect(body.code).toBe('MFA_REQUIRED'));

    await request(app.getHttpServer())
      .post(`/api/v1/auth/users/${target.body.id}/mfa/recovery-requests`)
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({
        currentPassword: 'incorrect-password',
        caseReference: 'SEC-42',
        mfaCode: actorMfaEnabled.body.recoveryCodes[0],
      })
      .expect(401);
    await request(app.getHttpServer())
      .post(`/api/v1/auth/users/${actor.body.user.id}/mfa/recovery-requests`)
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({
        currentPassword: recoveryAdminPassword,
        caseReference: 'SEC-42',
        mfaCode: actorMfaEnabled.body.recoveryCodes[0],
      })
      .expect(403);

    const recoveryRequest = await request(app.getHttpServer())
      .post(`/api/v1/auth/users/${target.body.id}/mfa/recovery-requests`)
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({
        currentPassword: recoveryAdminPassword,
        caseReference: 'SEC-42',
        mfaCode: actorMfaEnabled.body.recoveryCodes[0],
      })
      .expect(201)
      .expect(({ body }) => expect(body).toMatchObject({
        approvalRequired: true,
      }));
    expect(recoveryRequest.body.requestId).toBeTruthy();
    await request(app.getHttpServer())
      .post(`/api/v1/auth/users/${target.body.id}/mfa/recovery-requests`)
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({
        currentPassword: recoveryAdminPassword,
        caseReference: 'SEC-42',
        mfaCode: actorMfaEnabled.body.recoveryCodes[1],
      })
      .expect(409)
      .expect(({ body }) => expect(body.code).toBe('MFA_RECOVERY_REQUEST_PENDING'));
    await request(app.getHttpServer())
      .get('/api/v1/auth/mfa/recovery-requests')
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .expect(200)
      .expect(({ body }) => expect(body).toEqual([]));

    await request(app.getHttpServer())
      .get('/api/v1/auth/mfa/recovery-requests')
      .set('Authorization', `Bearer ${approverLogin.body.accessToken}`)
      .expect(200)
      .expect(({ body }) => expect(body).toEqual(expect.arrayContaining([
        expect.objectContaining({
          id: recoveryRequest.body.requestId,
          target_user_id: target.body.id,
          requested_by_user_id: actor.body.user.id,
          case_reference: 'SEC-42',
        }),
      ])));
    await request(app.getHttpServer())
      .post(`/api/v1/auth/mfa/recovery-requests/${recoveryRequest.body.requestId}/approve`)
      .set('Authorization', `Bearer ${approverLogin.body.accessToken}`)
      .send({
        currentPassword: approverPassword,
        caseReference: 'SEC-42',
        mfaCode: 'FFFF-FFFF-FFFF-FFFF-FFFF',
      })
      .expect(401)
      .expect(({ body }) => expect(body.code).toBe('INVALID_MFA_CODE'));
    await request(app.getHttpServer())
      .post(`/api/v1/auth/mfa/recovery-requests/${recoveryRequest.body.requestId}/approve`)
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({
        currentPassword: recoveryAdminPassword,
        caseReference: 'SEC-42',
        mfaCode: actorMfaEnabled.body.recoveryCodes[2],
      })
      .expect(403)
      .expect(({ body }) => expect(body.code).toBe('MFA_RECOVERY_SELF_APPROVAL'));
    await request(app.getHttpServer())
      .post(`/api/v1/auth/mfa/recovery-requests/${recoveryRequest.body.requestId}/approve`)
      .set('Authorization', `Bearer ${approverLogin.body.accessToken}`)
      .send({
        currentPassword: approverPassword,
        caseReference: 'SEC-OTHER',
        mfaCode: approverMfaEnabled.body.recoveryCodes[0],
      })
      .expect(409)
      .expect(({ body }) => expect(body.code).toBe('MFA_RECOVERY_CASE_REFERENCE_MISMATCH'));
    await request(app.getHttpServer())
      .post(`/api/v1/auth/mfa/recovery-requests/${recoveryRequest.body.requestId}/approve`)
      .set('Authorization', `Bearer ${approverLogin.body.accessToken}`)
      .send({
        currentPassword: approverPassword,
        caseReference: 'SEC-42',
        mfaCode: approverMfaEnabled.body.recoveryCodes[0],
      })
      .expect(200)
      .expect(({ body }) => expect(body).toEqual({
        mfaReset: true,
        sessionsRevoked: true,
      }));
    await request(app.getHttpServer())
      .get('/api/v1/stock/products')
      .set('Authorization', `Bearer ${targetApiKey.body.apiKey}`)
      .expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${targetLogin.body.accessToken}`)
      .expect(401);

    const restrictedLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ tenantCode: recoveryTenantCode, email: targetEmail, password: targetPassword })
      .expect(200)
      .expect(({ body }) => expect(body.mfaEnrollmentRequired).toBe(true));
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${restrictedLogin.body.accessToken}`)
      .expect(403)
      .expect(({ body }) => expect(body.code).toBe('MFA_ENROLLMENT_REQUIRED'));
    const reEnrollment = await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enrollment')
      .set('Authorization', `Bearer ${restrictedLogin.body.accessToken}`)
      .send({ password: targetPassword })
      .expect(200);
    await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enable')
      .set('Authorization', `Bearer ${restrictedLogin.body.accessToken}`)
      .send({
        code: generateTotpCode(
          reEnrollment.body.secret,
          Math.floor(Date.now() / 30_000),
        ),
      })
      .expect(200);
    const expiredRequest = await request(app.getHttpServer())
      .post(`/api/v1/auth/users/${target.body.id}/mfa/recovery-requests`)
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({
        currentPassword: recoveryAdminPassword,
        caseReference: 'SEC-44',
        mfaCode: actorMfaEnabled.body.recoveryCodes[3],
      })
      .expect(201);
    await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [actor.body.user.tenantId]);
      await trx('auth_mfa_recovery_requests')
        .where({ tenant_id: actor.body.user.tenantId, id: expiredRequest.body.requestId })
        .update({
          created_at: trx.raw("now() - interval '2 hours'"),
          expires_at: trx.raw("now() - interval '1 minute'"),
        });
    });
    await request(app.getHttpServer())
      .post(`/api/v1/auth/mfa/recovery-requests/${expiredRequest.body.requestId}/approve`)
      .set('Authorization', `Bearer ${approverLogin.body.accessToken}`)
      .send({
        currentPassword: approverPassword,
        caseReference: 'SEC-44',
        mfaCode: approverMfaEnabled.body.recoveryCodes[1],
      })
      .expect(409)
      .expect(({ body }) => expect(body.code).toBe('MFA_RECOVERY_REQUEST_EXPIRED'));
    const expiredStatus = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [actor.body.user.tenantId]);
      return trx('auth_mfa_recovery_requests')
        .where({ tenant_id: actor.body.user.tenantId, id: expiredRequest.body.requestId })
        .first('status');
    });
    expect(expiredStatus.status).toBe('expired');

    const recoveryAudit = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [actor.body.user.tenantId]);
      return trx('audit_logs')
        .where({
          tenant_id: actor.body.user.tenantId,
          action: 'auth.mfa.recovered',
          entity_id: target.body.id,
        })
        .first(['actor_user_id', 'metadata']);
    });
    expect(recoveryAudit.actor_user_id).toBe(approverLogin.body.user.id);
    expect(recoveryAudit.metadata).toMatchObject({
      caseReference: 'SEC-42',
      sessionsRevoked: true,
      requestedByUserId: actor.body.user.id,
      approvedByUserId: approverLogin.body.user.id,
    });
  }, 45_000);

  it('issues scoped API keys once, authenticates them, expires and revokes them', async () => {
    const apiTenantCode = `API-KEY-${randomUUID()}`;
    const apiAdminEmail = `api-admin-${randomUUID()}@example.test`;
    const apiAdminPassword = randomBytes(32).toString('base64url');
    await migrationDb('tenants').insert({
      code: apiTenantCode,
      name: 'API key integration test',
    });
    await bootstrapFirstAdmin(migrationDb, {
      tenantCode: apiTenantCode,
      email: apiAdminEmail,
      displayName: 'API Key Admin',
      password: apiAdminPassword,
    });
    const actor = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        tenantCode: apiTenantCode,
        email: apiAdminEmail,
        password: apiAdminPassword,
      })
      .expect(200);
    const createKey = (
      name,
      expiresInDays = 30,
      permissions = ['stock:read'],
      mfaCode = '000000',
    ) => request(app.getHttpServer())
      .post('/api/v1/auth/api-keys')
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({
        name,
        permissions,
        expiresInDays,
        currentPassword: apiAdminPassword,
        mfaCode,
      });

    await createKey('Without MFA').expect(403)
      .expect(({ body }) => expect(body.code).toBe('MFA_REQUIRED'));

    const enrollment = await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enrollment')
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({ password: apiAdminPassword })
      .expect(200);
    const mfaEnabled = await request(app.getHttpServer())
      .post('/api/v1/auth/mfa/enable')
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({
        code: generateTotpCode(
          enrollment.body.secret,
          Math.floor(Date.now() / 30_000),
        ),
      })
      .expect(200);
    expect(mfaEnabled.body.recoveryCodes).toHaveLength(10);

    await createKey('Invalid administration scope', 30, ['users:create']).expect(400);

    await createKey(
      'Invalid MFA step-up',
      30,
      ['stock:read'],
      'FFFF-FFFF-FFFF-FFFF-FFFF',
    ).expect(401).expect(({ body }) => expect(body.code).toBe('INVALID_MFA_CODE'));
    const issued = await createKey(
      'Stock read integration',
      30,
      ['stock:read'],
      mfaEnabled.body.recoveryCodes[0],
    ).expect(201);
    expect(issued.body.apiKey).toMatch(
      new RegExp(`^sgasp_${actor.body.user.tenantId}\\.[0-9a-f-]{36}\\.[A-Za-z0-9_-]{43}$`),
    );
    const expired = await createKey(
      'Expiring stock read integration',
      1,
      ['stock:read'],
      mfaEnabled.body.recoveryCodes[1],
    ).expect(201);

    const listed = await request(app.getHttpServer())
      .get('/api/v1/auth/api-keys')
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .expect(200);
    expect(listed.body.data).toHaveLength(2);
    expect(listed.body.data.every((key) => !Object.hasOwn(key, 'apiKey')
      && !Object.hasOwn(key, 'key_hash'))).toBe(true);

    await request(app.getHttpServer())
      .get('/api/v1/stock/products')
      .set('Authorization', `Bearer ${issued.body.apiKey}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${issued.body.apiKey}`)
      .expect(403);
    const storedKey = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [actor.body.user.tenantId]);
      return trx('api_keys')
        .where({ tenant_id: actor.body.user.tenantId, id: issued.body.id })
        .first(['key_hash', 'last_used_at']);
    });
    expect(storedKey.key_hash).toBe(hashApiKeyToken(issued.body.apiKey));
    expect(storedKey.last_used_at).toBeTruthy();

    const foreignTenant = await migrationDb('tenants')
      .whereNot('id', actor.body.user.tenantId)
      .first('id');
    expect(foreignTenant).toBeDefined();
    const foreignTenantKey = issued.body.apiKey.replace(
      actor.body.user.tenantId,
      foreignTenant.id,
    );
    await request(app.getHttpServer())
      .get('/api/v1/stock/products')
      .set('Authorization', `Bearer ${foreignTenantKey}`)
      .expect(401);

    await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [actor.body.user.tenantId]);
      await trx('api_keys')
        .where({ tenant_id: actor.body.user.tenantId, id: expired.body.id })
        .update({
          created_at: trx.raw("now() - interval '2 days'"),
          expires_at: trx.raw("now() - interval '1 second'"),
        });
    });
    await request(app.getHttpServer())
      .get('/api/v1/stock/products')
      .set('Authorization', `Bearer ${expired.body.apiKey}`)
      .expect(401);

    await request(app.getHttpServer())
      .post(`/api/v1/auth/api-keys/${issued.body.id}/revoke`)
      .set('Authorization', `Bearer ${actor.body.accessToken}`)
      .send({
        currentPassword: apiAdminPassword,
        mfaCode: mfaEnabled.body.recoveryCodes[2],
      })
      .expect(200)
      .expect(({ body }) => expect(body.revoked).toBe(true));
    await request(app.getHttpServer())
      .get('/api/v1/stock/products')
      .set('Authorization', `Bearer ${issued.body.apiKey}`)
      .expect(401);

    const passwordRecoveryKey = await createKey(
      'Password recovery revocation',
      30,
      ['stock:read'],
      mfaEnabled.body.recoveryCodes[3],
    ).expect(201);
    await request(app.getHttpServer())
      .get('/api/v1/stock/products')
      .set('Authorization', `Bearer ${passwordRecoveryKey.body.apiKey}`)
      .expect(200);
    const authService = app.get(AuthService);
    const recovery = await authService.issuePasswordRecovery(actor.body.user, {
      email: apiAdminEmail,
      currentPassword: apiAdminPassword,
    });
    await authService.completePasswordRecovery({
      tenantCode: apiTenantCode,
      email: apiAdminEmail,
      recoveryToken: recovery.recoveryToken,
      password: randomBytes(32).toString('base64url'),
    });
    await request(app.getHttpServer())
      .get('/api/v1/stock/products')
      .set('Authorization', `Bearer ${passwordRecoveryKey.body.apiKey}`)
      .expect(401);

    const auditActions = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [actor.body.user.tenantId]);
      return trx('audit_logs')
        .where({ tenant_id: actor.body.user.tenantId })
        .whereIn('action', ['auth.api_key.created', 'auth.api_key.revoked'])
        .pluck('action');
    });
    expect(auditActions).toEqual(expect.arrayContaining([
      'auth.api_key.created',
      'auth.api_key.revoked',
    ]));
  });

  it('documents all 89 HTTP operations in OpenAPI', () => {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('SIGASP API').setVersion('2.0.0').addBearerAuth().build(),
    );
    const operationCount = Object.values(document.paths).reduce((count, path) => (
      count + Object.keys(path).filter((method) => (
        ['get', 'post', 'put', 'patch', 'delete'].includes(method)
      )).length
    ), 0);
    expect(operationCount).toBe(89);

    expect(document.paths['/api/v1/auth/login'].post.responses['429']).toMatchObject({
      description: 'Login attempt rate limit exceeded.',
    });
    expect(document.paths['/api/v1/auth/password-recovery/complete'].post.responses['429']).toMatchObject({
      description: 'Password recovery attempt limit exceeded.',
    });
    expect(document.components.securitySchemes.bearer.type).toBe('http');

    const health = document.paths['/api/v1/health'].get;
    expect(health.summary).toBe('Check API and database health');
    expect(health.security).toBeUndefined();
    expect(health.responses['200'].content['application/json'].schema.required)
      .toEqual(['status', 'database', 'uptime']);
    expect(health.responses['503'].content['application/json'].schema.properties)
      .toHaveProperty('details');

    const definitions = document.paths['/api/v1/workflows/definitions'];
    const createDefinition = definitions.post;
    const definitionRequest = createDefinition.requestBody.content['application/json'].schema;
    expect(createDefinition.summary).toBe('Create a workflow definition');
    expect(definitionRequest.required).toEqual([
      'code',
      'name',
      'subjectType',
      'initialState',
      'transitions',
    ]);
    expect(definitionRequest.properties.transitions).toMatchObject({
      type: 'array',
      minItems: 1,
      maxItems: 100,
    });
    expect(createDefinition.responses['201'].content['application/json'].schema)
      .toHaveProperty('properties.transitions');
    expect(definitions.get.responses['200'].content['application/json'].schema)
      .toMatchObject({ type: 'array' });

    const instances = document.paths['/api/v1/workflows/instances'];
    const createInstance = instances.post;
    const instanceRequest = createInstance.requestBody.content['application/json'].schema;
    expect(createInstance.summary).toBe('Create a workflow instance');
    expect(instanceRequest.required).toEqual([
      'definitionId',
      'subjectType',
      'subjectId',
      'idempotencyKey',
    ]);
    expect(instanceRequest.required).not.toContain('metadata');
    expect(createInstance.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('actions');

    const instancePath = document.paths['/api/v1/workflows/instances/{id}'];
    expect(instancePath.get.parameters).toEqual(expect.arrayContaining([
      expect.objectContaining({
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'string', format: 'uuid' },
      }),
    ]));
    expect(instancePath.get.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('currentAssignment');
    expect(instancePath.get.responses['200'].content['application/json'].schema.properties.currentAssignment)
      .toMatchObject({ nullable: true });

    const transitions = document.paths['/api/v1/workflows/instances/{id}/transitions'].post;
    const transitionRequest = transitions.requestBody.content['application/json'].schema;
    expect(transitions.summary).toBe('Apply a workflow transition');
    expect(transitionRequest.required).toEqual(['toState', 'reason', 'idempotencyKey']);
    expect(transitions.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('actions');

    const overdue = document.paths['/api/v1/workflows/overdue'].get;
    expect(overdue.summary).toBe('List overdue workflow assignments');
    expect(overdue.responses['200'].content['application/json'].schema).toMatchObject({
      type: 'array',
      maxItems: 100,
      items: {
        required: [
          'instanceId',
          'definitionId',
          'subjectType',
          'subjectId',
          'state',
          'version',
          'assigneeUserId',
          'dueAt',
        ],
      },
    });
    expect(overdue.responses['401'].description).toContain('bearer access token');
    expect(overdue.responses['403'].description).toContain('workflow:read');

    const assignment = document.paths['/api/v1/workflows/instances/{id}/assignments'].post;
    const assignmentSchema = assignment.requestBody.content['application/json'].schema;
    expect(assignment.summary).toBe('Assign or reassign a workflow step');
    expect(assignmentSchema.required).toEqual(['assigneeUserId', 'reason', 'idempotencyKey']);
    expect(assignmentSchema.properties.dueAt).toMatchObject({
      type: 'string',
      format: 'date-time',
      nullable: true,
    });
    expect(assignmentSchema.required).not.toContain('dueAt');
    expect(assignment.responses['201'].description).toContain('assignment history');
    expect(assignment.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('assignments');

    const delegation = document.paths['/api/v1/workflows/instances/{id}/assignments/delegate'].post;
    const delegationSchema = delegation.requestBody.content['application/json'].schema;
    expect(delegation.summary).toBe('Delegate the current workflow assignment');
    expect(delegationSchema).toMatchObject({
      type: 'object',
      additionalProperties: false,
      required: ['assigneeUserId', 'reason', 'idempotencyKey'],
    });
    expect(delegationSchema.properties).not.toHaveProperty('dueAt');
    expect(delegation.description).toContain('preserves the current deadline');
    expect(delegation.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('currentAssignment');

    const workflowOperations = [
      createDefinition,
      definitions.get,
      createInstance,
      instancePath.get,
      transitions,
      assignment,
      delegation,
      overdue,
    ];
    const successStatuses = ['201', '200', '201', '200', '201', '201', '201', '200'];
    for (let index = 0; index < workflowOperations.length; index += 1) {
      const operation = workflowOperations[index];
      expect(operation.security).toContainEqual({ bearer: [] });
      expect(operation.responses).toHaveProperty(successStatuses[index]);
      expect(operation.responses[successStatuses[index]].content['application/json'].schema)
        .toBeDefined();
      expect(operation.responses).toHaveProperty('401');
      expect(operation.responses).toHaveProperty('403');
    }

    const suppliers = document.paths['/api/v1/procurement/suppliers'];
    const requests = document.paths['/api/v1/procurement/requests'];
    const requestIdPath = '/api/v1/procurement/requests/{id}';
    const quotes = document.paths[`${requestIdPath}/quotes`].post;
    const comparison = document.paths[`${requestIdPath}/quote-comparison`].get;
    const award = document.paths[`${requestIdPath}/award`].post;
    const orders = document.paths['/api/v1/procurement/orders'];
    const receipts = document.paths['/api/v1/procurement/receipts'];
    const orderReceipts = document.paths['/api/v1/procurement/orders/{id}/receipts'].post;
    const invoices = document.paths['/api/v1/procurement/invoices'];
    const invoicePath = document.paths['/api/v1/procurement/invoices/{id}'];
    const acceptInvoiceException = document.paths[
      '/api/v1/procurement/invoices/{id}/accept-exception'
    ].post;

    const supplierRequest = suppliers.post.requestBody.content['application/json'].schema;
    expect(supplierRequest.required).toEqual(['code', 'name']);
    expect(suppliers.post.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('createdBy');
    expect(suppliers.get.parameters.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining(['page', 'pageSize', 'search', 'active']));

    const requestBody = requests.post.requestBody.content['application/json'].schema;
    expect(requestBody.required).toEqual(['code', 'title', 'idempotencyKey', 'lines']);
    expect(requestBody.properties.lines).toMatchObject({ type: 'array', minItems: 1, maxItems: 100 });
    expect(requestBody.properties.lines.items.properties.quantity.type).toBe('string');
    expect(requests.get.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('totalPages');
    expect(document.paths[requestIdPath].get.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('approvalState');

    expect(quotes.requestBody.content['application/json'].schema.required).toEqual([
      'supplierId',
      'quoteReference',
      'currency',
      'deliveryDays',
      'idempotencyKey',
      'lines',
    ]);
    expect(comparison.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('quotes');
    expect(award.requestBody.content['application/json'].schema.required)
      .toEqual(['quoteId', 'idempotencyKey']);
    expect(award.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('purchaseOrderId');

    expect(orders.get.parameters.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining(['page', 'pageSize', 'requestId']));
    expect(document.paths['/api/v1/procurement/orders/{id}'].get.responses['200']
      .content['application/json'].schema.properties).toHaveProperty('lines');
    expect(orderReceipts.requestBody.content['application/json'].schema.properties.lines.items.properties)
      .toHaveProperty('quantityReceived');
    expect(receipts.get.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('items');

    const invoiceRequest = invoices.post.requestBody.content['application/json'].schema;
    expect(invoiceRequest.required).toEqual([
      'purchaseOrderId',
      'invoiceNumber',
      'invoiceDate',
      'currency',
      'idempotencyKey',
      'lines',
    ]);
    expect(invoiceRequest.properties.lines.items.properties).toHaveProperty('unitPrice');
    expect(invoices.get.parameters.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining(['page', 'pageSize', 'purchaseOrderId', 'status']));
    expect(invoicePath.get.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('exceptionApprovalState');
    expect(acceptInvoiceException.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('acceptedAt');
    expect(acceptInvoiceException).not.toHaveProperty('requestBody');

    const procurementOperations = [
      suppliers.post,
      suppliers.get,
      requests.post,
      requests.get,
      document.paths[requestIdPath].get,
      quotes,
      comparison,
      award,
      orders.get,
      document.paths['/api/v1/procurement/orders/{id}'].get,
      orderReceipts,
      receipts.get,
      invoices.post,
      invoices.get,
      invoicePath.get,
      acceptInvoiceException,
    ];
    const procurementSuccessStatuses = [
      '201',
      '200',
      '201',
      '200',
      '200',
      '201',
      '200',
      '201',
      '200',
      '200',
      '201',
      '200',
      '201',
      '200',
      '200',
      '201',
    ];
    for (let index = 0; index < procurementOperations.length; index += 1) {
      const operation = procurementOperations[index];
      expect(operation.security).toContainEqual({ bearer: [] });
      expect(operation.responses).toHaveProperty(procurementSuccessStatuses[index]);
      expect(operation.responses[procurementSuccessStatuses[index]]
        .content['application/json'].schema).toBeDefined();
      expect(operation.responses).toHaveProperty('400');
      expect(operation.responses).toHaveProperty('401');
      expect(operation.responses).toHaveProperty('403');
    }

    const lots = document.paths['/api/v1/lots'];
    const createLot = lots.post;
    const lotList = lots.get;
    const lotBalance = document.paths['/api/v1/lots/{lotId}/balance'].get;
    const recallLot = document.paths['/api/v1/lots/{lotId}/recall'].post;
    const lotRequest = createLot.requestBody.content['application/json'].schema;
    expect(lotRequest.required).toEqual(['productId', 'lotNumber', 'idempotencyKey']);
    expect(lotRequest.properties.manufacturedOn).toMatchObject({ type: 'string', format: 'date' });
    expect(lotRequest.required).not.toContain('expiresOn');
    expect(createLot.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('tenant_id');
    expect(lotList.parameters.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining(['page', 'pageSize', 'productId', 'status', 'expiresBefore']));
    expect(lotList.responses['200'].content['application/json'].schema.properties.items.items.properties)
      .toHaveProperty('onHand');
    expect(lotBalance.parameters.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining(['lotId', 'locationId']));
    expect(lotBalance.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('balance');
    expect(recallLot.requestBody.content['application/json'].schema.required).toEqual(['reason']);
    expect(recallLot.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('recall_reason');

    const lotsOperations = [createLot, lotList, lotBalance, recallLot];
    const lotsSuccessStatuses = ['201', '200', '200', '201'];
    for (let index = 0; index < lotsOperations.length; index += 1) {
      const operation = lotsOperations[index];
      expect(operation.security).toContainEqual({ bearer: [] });
      expect(operation.responses).toHaveProperty(lotsSuccessStatuses[index]);
      expect(operation.responses[lotsSuccessStatuses[index]]
        .content['application/json'].schema).toBeDefined();
      expect(operation.responses).toHaveProperty('400');
      expect(operation.responses).toHaveProperty('401');
      expect(operation.responses).toHaveProperty('403');
    }

    const validationError = createLot.responses['400'].content['application/json'].schema;
    expect(validationError.properties.details.oneOf[0].type).toBe('array');

    const accounts = document.paths['/api/v1/finance/accounts'];
    const budgets = document.paths['/api/v1/finance/budgets'];
    const journals = document.paths['/api/v1/finance/journals'];
    const journalById = document.paths['/api/v1/finance/journals/{id}'].get;
    const payments = document.paths['/api/v1/finance/payments'];
    const paymentById = document.paths['/api/v1/finance/payments/{id}'].get;
    const reversePayment = document.paths['/api/v1/finance/payments/{id}/reverse'].post;

    expect(accounts.post.requestBody.content['application/json'].schema.required)
      .toEqual(['code', 'name', 'accountType']);
    expect(accounts.post.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('tenant_id');
    expect(accounts.get.parameters.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining(['page', 'pageSize', 'accountType', 'active']));

    expect(budgets.post.requestBody.content['application/json'].schema.required)
      .toEqual(['code', 'name', 'accountId', 'periodStart', 'periodEnd', 'amount']);
    expect(budgets.post.requestBody.content['application/json'].schema.properties.amount)
      .toMatchObject({ type: 'string', pattern: '^\\d{1,16}(\\.\\d{1,2})?$' });
    expect(budgets.get.parameters.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining(['page', 'pageSize', 'accountId', 'from', 'to']));
    expect(budgets.get.responses['200'].content['application/json'].schema.properties.items.items.properties)
      .toHaveProperty('availableAmount');

    const journalRequest = journals.post.requestBody.content['application/json'].schema;
    expect(journalRequest.required).toEqual([
      'transactionDate',
      'currency',
      'description',
      'idempotencyKey',
      'lines',
    ]);
    expect(journalRequest.properties.lines).toMatchObject({ minItems: 2, maxItems: 100 });
    expect(journalRequest.properties.lines.items.properties.debit.default).toBe('0');
    expect(journals.get.parameters.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining(['page', 'pageSize', 'from', 'to', 'currency']));
    expect(journals.get.responses['200'].content['application/json'].schema.properties.items.items.properties)
      .toHaveProperty('lines');
    expect(journalById.parameters).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'id', in: 'path', schema: { type: 'string', format: 'uuid' } }),
    ]));

    const paymentRequest = payments.post.requestBody.content['application/json'].schema;
    expect(paymentRequest.required).toEqual([
      'direction',
      'paidOn',
      'currency',
      'amount',
      'description',
      'cashAccountId',
      'counterAccountId',
      'idempotencyKey',
    ]);
    expect(paymentRequest.required).not.toContain('budgetId');
    expect(payments.get.parameters.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining(['page', 'pageSize', 'direction', 'from', 'to']));
    expect(paymentById.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('journalEntry');
    expect(reversePayment.requestBody.content['application/json'].schema.required)
      .toEqual(['reversalDate', 'reason', 'idempotencyKey']);
    expect(reversePayment.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('reversalEntry');

    const financeOperations = [
      accounts.post,
      accounts.get,
      budgets.post,
      budgets.get,
      journals.post,
      journals.get,
      journalById,
      payments.post,
      payments.get,
      paymentById,
      reversePayment,
    ];
    const financeSuccessStatuses = [
      '201',
      '200',
      '201',
      '200',
      '201',
      '200',
      '200',
      '201',
      '200',
      '200',
      '201',
    ];
    for (let index = 0; index < financeOperations.length; index += 1) {
      const operation = financeOperations[index];
      expect(operation.security).toContainEqual({ bearer: [] });
      expect(operation.responses).toHaveProperty(financeSuccessStatuses[index]);
      expect(operation.responses[financeSuccessStatuses[index]]
        .content['application/json'].schema).toBeDefined();
      expect(operation.responses).toHaveProperty('400');
      expect(operation.responses).toHaveProperty('401');
      expect(operation.responses).toHaveProperty('403');
    }

    const stockWarehouses = document.paths['/api/v1/stock/warehouses'];
    const stockLocations = document.paths['/api/v1/stock/locations'];
    const stockProducts = document.paths['/api/v1/stock/products'];
    const stockMovements = document.paths['/api/v1/stock/movements'];
    const stockBalance = document.paths['/api/v1/stock/products/{productId}/balance'].get;
    const createWarehouse = stockWarehouses.post;
    const listWarehouses = stockWarehouses.get;
    const createLocation = stockLocations.post;
    const listLocations = stockLocations.get;
    const createProduct = stockProducts.post;
    const listProducts = stockProducts.get;
    const recordMovement = stockMovements.post;
    const listMovements = stockMovements.get;

    expect(createWarehouse.requestBody.content['application/json'].schema.required)
      .toEqual(['code', 'name']);
    expect(createWarehouse.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('tenant_id');
    expect(listWarehouses.parameters.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining(['page', 'pageSize', 'isActive']));

    expect(createLocation.requestBody.content['application/json'].schema.required)
      .toEqual(['warehouseId', 'code', 'name']);
    expect(createLocation.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('warehouse_id');
    expect(listLocations.parameters.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining(['page', 'pageSize', 'warehouseId', 'isActive']));
    expect(listLocations.parameters).toContainEqual(expect.objectContaining({
      name: 'warehouseId',
      in: 'query',
      schema: { type: 'string', format: 'uuid' },
    }));

    const productRequest = createProduct.requestBody.content['application/json'].schema;
    expect(productRequest.required).toEqual(['sku', 'name']);
    expect(productRequest.properties.lotTrackingEnabled.default).toBe(false);
    expect(createProduct.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('lot_tracking_enabled');
    expect(listProducts.parameters.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining(['page', 'pageSize', 'search', 'isActive']));
    expect(listProducts.responses['200'].content['application/json'].schema.properties.items.items
      .properties).toHaveProperty('lotTrackingEnabled');

    const movementRequest = recordMovement.requestBody.content['application/json'].schema;
    expect(movementRequest.required).toEqual([
      'productId',
      'operation',
      'quantity',
      'reason',
      'idempotencyKey',
    ]);
    expect(movementRequest.properties.quantity).toMatchObject({ type: 'integer', minimum: 1 });
    expect(recordMovement.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('idempotency_key');
    expect(listMovements.parameters.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining([
        'page',
        'pageSize',
        'productId',
        'locationId',
        'lotId',
        'operation',
        'from',
        'to',
      ]));
    expect(listMovements.parameters).toContainEqual(expect.objectContaining({
      name: 'productId',
      in: 'query',
      schema: { type: 'string', format: 'uuid' },
    }));
    expect(listMovements.responses['200'].content['application/json'].schema.properties.items.items
      .properties).toHaveProperty('productSku');

    expect(stockBalance.parameters).toEqual(expect.arrayContaining([
      expect.objectContaining({
        name: 'productId',
        in: 'path',
        schema: { type: 'string', format: 'uuid' },
      }),
      expect.objectContaining({ name: 'locationId', in: 'query' }),
      expect.objectContaining({ name: 'lotId', in: 'query' }),
    ]));
    expect(stockBalance.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('balance');

    const stockOperations = [
      createWarehouse,
      listWarehouses,
      createLocation,
      listLocations,
      createProduct,
      listProducts,
      recordMovement,
      listMovements,
      stockBalance,
    ];
    const stockSuccessStatuses = ['201', '200', '201', '200', '201', '200', '201', '200', '200'];
    for (let index = 0; index < stockOperations.length; index += 1) {
      const operation = stockOperations[index];
      expect(operation.security).toContainEqual({ bearer: [] });
      expect(operation.responses).toHaveProperty(stockSuccessStatuses[index]);
      expect(operation.responses[stockSuccessStatuses[index]]
        .content['application/json'].schema).toBeDefined();
      expect(operation.responses).toHaveProperty('401');
      expect(operation.responses).toHaveProperty('403');
    }
    expect(createProduct.responses['409']).toBeDefined();
    expect(createLocation.responses['404']).toBeDefined();
    expect(recordMovement.responses['409']).toBeDefined();
    expect(stockBalance.responses['404']).toBeDefined();

    const transfers = document.paths['/api/v1/transfers'];
    const createTransfer = transfers.post;
    const listTransfers = transfers.get;
    const getTransfer = document.paths['/api/v1/transfers/{id}'].get;
    const executeTransfer = document.paths['/api/v1/transfers/{id}/execute'].post;
    const cancelTransfer = document.paths['/api/v1/transfers/{id}/cancel'].post;
    const transferRequest = createTransfer.requestBody.content['application/json'].schema;

    expect(transferRequest.required).toEqual([
      'sourceLocationId',
      'destinationLocationId',
      'reason',
      'idempotencyKey',
      'lines',
    ]);
    expect(transferRequest.required).not.toContain('approvalDefinitionId');
    expect(transferRequest.properties.lines).toMatchObject({ minItems: 1, maxItems: 100 });
    expect(transferRequest.properties.lines.items.required).toEqual(['productId', 'quantity']);
    expect(transferRequest.properties.lines.items.properties.lotId).toMatchObject({
      type: 'string',
      format: 'uuid',
    });
    expect(createTransfer.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('destinationWarehouseId');

    expect(listTransfers.parameters.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining(['page', 'pageSize', 'status']));
    expect(listTransfers.parameters.find((parameter) => parameter.name === 'status').schema.enum)
      .toEqual(['pending', 'completed', 'cancelled']);
    expect(listTransfers.responses['200'].content['application/json'].schema.properties.items.items
      .properties).toHaveProperty('sourceLocationId');

    for (const operation of [getTransfer, executeTransfer, cancelTransfer]) {
      expect(operation.parameters).toContainEqual(expect.objectContaining({
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'string', format: 'uuid' },
      }));
      expect(operation.responses[operation === getTransfer ? '200' : '201']
        .content['application/json'].schema.properties).toHaveProperty('workflowInstances');
    }
    expect(getTransfer.responses['200'].content['application/json'].schema.properties.lines.items
      .properties).toHaveProperty('lotNumber');
    expect(executeTransfer).not.toHaveProperty('requestBody');
    expect(cancelTransfer).not.toHaveProperty('requestBody');
    expect(createTransfer.description).toContain('not an in-transit shipment');
    expect(executeTransfer.description).toContain('atomically');

    const transferOperations = [
      createTransfer,
      listTransfers,
      getTransfer,
      executeTransfer,
      cancelTransfer,
    ];
    const transferSuccessStatuses = ['201', '200', '200', '201', '201'];
    for (let index = 0; index < transferOperations.length; index += 1) {
      const operation = transferOperations[index];
      expect(operation.security).toContainEqual({ bearer: [] });
      expect(operation.responses).toHaveProperty(transferSuccessStatuses[index]);
      expect(operation.responses[transferSuccessStatuses[index]]
        .content['application/json'].schema).toBeDefined();
      expect(operation.responses).toHaveProperty('401');
      expect(operation.responses).toHaveProperty('403');
    }
    expect(createTransfer.responses['400']).toBeDefined();
    expect(createTransfer.responses['404']).toBeDefined();
    expect(createTransfer.responses['409']).toBeDefined();
    expect(executeTransfer.responses['409']).toBeDefined();
    expect(cancelTransfer.responses['409']).toBeDefined();

    const registerDevice = document.paths['/api/v1/offline/devices'].post;
    const listDevices = document.paths['/api/v1/offline/devices'].get;
    const revokeDevice = document.paths['/api/v1/offline/devices/{id}/revoke'].post;
    const syncBatch = document.paths['/api/v1/offline/sync'].post;
    const outbox = document.paths['/api/v1/offline/outbox'].get;
    const acknowledgeOutbox = document.paths['/api/v1/offline/outbox/ack'].post;

    expect(registerDevice.requestBody.content['application/json'].schema.required)
      .toEqual(['deviceId', 'name', 'platform', 'clientVersion']);
    expect(registerDevice.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('lastReservedSequence');
    expect(listDevices.responses['200'].content['application/json'].schema.items.properties)
      .toHaveProperty('lastClientSequence');
    expect(listDevices.responses['200'].content['application/json'].schema.items.properties)
      .toHaveProperty('lastReservedSequence');
    expect(revokeDevice.parameters).toEqual(expect.arrayContaining([
      expect.objectContaining({
        name: 'id',
        in: 'path',
        schema: { type: 'string', format: 'uuid' },
      }),
    ]));

    const batchRequest = syncBatch.requestBody.content['application/json'].schema;
    expect(batchRequest.properties.operations).toMatchObject({ minItems: 1, maxItems: 100 });
    expect(batchRequest.properties.operations.items.properties.commandType.enum)
      .toEqual([
        'stock.movement.record',
        'procurement.request.create',
        'finance.payment.create',
      ]);
    expect(syncBatch.responses['201'].content['application/json'].schema.properties.results.items
      .properties.status.enum).toEqual(['pending', 'applied', 'conflict', 'failed']);

    expect(outbox.parameters.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining(['deviceId', 'after', 'pageSize']));
    expect(outbox.parameters.find((parameter) => parameter.name === 'deviceId').required).toBe(true);
    expect(outbox.responses['200'].content['application/json'].schema.properties.items.items
      .properties.payload.properties).toHaveProperty('commandType');
    expect(acknowledgeOutbox.requestBody.content['application/json'].schema.required)
      .toEqual(['deviceId', 'through']);

    const offlineOperations = [
      registerDevice,
      listDevices,
      revokeDevice,
      syncBatch,
      outbox,
      acknowledgeOutbox,
    ];
    const offlineSuccessStatuses = ['201', '200', '201', '201', '200', '201'];
    for (let index = 0; index < offlineOperations.length; index += 1) {
      const operation = offlineOperations[index];
      expect(operation.security).toContainEqual({ bearer: [] });
      expect(operation.responses).toHaveProperty(offlineSuccessStatuses[index]);
      expect(operation.responses[offlineSuccessStatuses[index]]
        .content['application/json'].schema).toBeDefined();
      expect(operation.responses).toHaveProperty('401');
      expect(operation.responses).toHaveProperty('403');
    }
    expect(registerDevice.responses['400'].content['application/json'].schema.properties)
      .toHaveProperty('details');
    expect(syncBatch.responses['404']).toBeDefined();
    expect(syncBatch.responses['409']).toBeDefined();
    expect(outbox.responses['404']).toBeDefined();

    const login = document.paths['/api/v1/auth/login'].post;
    const refresh = document.paths['/api/v1/auth/refresh'].post;
    const logout = document.paths['/api/v1/auth/logout'].post;
    const me = document.paths['/api/v1/auth/me'].get;
    const createUser = document.paths['/api/v1/auth/users'].post;
    const listUsers = document.paths['/api/v1/auth/users'].get;
    const updateUser = document.paths['/api/v1/auth/users/{userId}'].patch;
    const mfaEnrollment = document.paths['/api/v1/auth/mfa/enrollment'].post;
    const enableMfa = document.paths['/api/v1/auth/mfa/enable'].post;
    const disableMfa = document.paths['/api/v1/auth/mfa/disable'].post;
    const requestMfaRecovery = document.paths[
      '/api/v1/auth/users/{userId}/mfa/recovery-requests'
    ].post;
    const mfaRecoveryRequests = document.paths['/api/v1/auth/mfa/recovery-requests'].get;
    const approveMfaRecovery = document.paths[
      '/api/v1/auth/mfa/recovery-requests/{requestId}/approve'
    ].post;
    const getMfaPolicy = document.paths['/api/v1/auth/mfa/policy'].get;
    const updateMfaPolicy = document.paths['/api/v1/auth/mfa/policy'].put;
    const issuePasswordRecovery = document.paths['/api/v1/auth/users/password-recovery'].post;
    const completePasswordRecovery = document.paths['/api/v1/auth/password-recovery/complete'].post;
    const createApiKey = document.paths['/api/v1/auth/api-keys'].post;
    const listApiKeys = document.paths['/api/v1/auth/api-keys'].get;
    const getApiKey = document.paths['/api/v1/auth/api-keys/{keyId}'].get;
    const revokeApiKey = document.paths['/api/v1/auth/api-keys/{keyId}/revoke'].post;

    expect(login.requestBody.content['application/json'].schema.required)
      .toEqual(['tenantCode', 'email', 'password']);
    expect(login.requestBody.content['application/json'].schema.properties.mfaCode)
      .toBeDefined();
    expect(login.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('refreshToken');
    expect(login.responses['429'].description).toBe('Login attempt rate limit exceeded.');
    expect(login.responses['429'].content['application/json'].schema.properties)
      .toHaveProperty('requestId');
    expect(refresh.requestBody.content['application/json'].schema.required).toEqual(['refreshToken']);
    expect(logout.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('loggedOut');
    expect(me.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('permissions');

    expect(createUser.requestBody.content['application/json'].schema.properties.role.enum)
      .toContain('ORG_ADMIN');
    expect(createUser.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('tenant_id');
    expect(listUsers.responses['200'].content['application/json'].schema.properties.data.items.properties)
      .not.toHaveProperty('password_hash');
    expect(updateUser.security).toContainEqual({ bearer: [] });
    expect(updateUser.requestBody.content['application/json'].schema.required).toEqual(['expectedVersion']);
    expect(updateUser.responses).toHaveProperty('409');
    expect(updateUser.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('version');
    expect(mfaEnrollment.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('provisioningUri');
    expect(enableMfa.responses['200'].content['application/json'].schema.properties.recoveryCodes)
      .toMatchObject({ minItems: 10, maxItems: 10 });
    expect(disableMfa.requestBody.content['application/json'].schema.required)
      .toEqual(['password', 'code']);

    expect(requestMfaRecovery.parameters).toContainEqual(expect.objectContaining({
      name: 'userId',
      in: 'path',
      schema: { type: 'string', format: 'uuid' },
    }));
    expect(requestMfaRecovery.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('approvalRequired');
    expect(mfaRecoveryRequests.responses['200'].content['application/json'].schema)
      .toMatchObject({ type: 'array', maxItems: 100 });
    expect(approveMfaRecovery.requestBody.content['application/json'].schema.required)
      .toEqual(['currentPassword', 'mfaCode', 'caseReference']);
    expect(approveMfaRecovery.parameters).toContainEqual(expect.objectContaining({
      name: 'requestId',
      in: 'path',
      schema: { type: 'string', format: 'uuid' },
    }));

    expect(getMfaPolicy.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('requiredRoles');
    expect(updateMfaPolicy.requestBody.content['application/json'].schema.required)
      .toEqual(['requiredRoles']);
    expect(issuePasswordRecovery.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('recoveryToken');
    expect(completePasswordRecovery.responses['429'].description)
      .toBe('Password recovery attempt limit exceeded.');
    expect(completePasswordRecovery.responses['429'].content['application/json'].schema.properties)
      .toHaveProperty('requestId');
    expect(completePasswordRecovery.security).toBeUndefined();

    expect(createApiKey.requestBody.content['application/json'].schema.properties.permissions)
      .toMatchObject({ minItems: 1, maxItems: 20, uniqueItems: true });
    expect(createApiKey.responses['201'].content['application/json'].schema.properties)
      .toHaveProperty('apiKey');
    expect(listApiKeys.parameters.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining(['page', 'limit']));
    expect(listApiKeys.responses['200'].content['application/json'].schema.properties.data.items
      .properties).not.toHaveProperty('apiKey');
    expect(getApiKey.parameters).toContainEqual(expect.objectContaining({
      name: 'keyId',
      in: 'path',
      schema: { type: 'string', format: 'uuid' },
    }));
    expect(revokeApiKey.requestBody.content['application/json'].schema.required)
      .toEqual(['currentPassword', 'mfaCode']);
    expect(revokeApiKey.responses['200'].content['application/json'].schema.properties)
      .toHaveProperty('revoked');

    const authOperations = [
      login,
      refresh,
      logout,
      me,
      createUser,
      mfaEnrollment,
      enableMfa,
      disableMfa,
      requestMfaRecovery,
      mfaRecoveryRequests,
      approveMfaRecovery,
      getMfaPolicy,
      updateMfaPolicy,
      issuePasswordRecovery,
      completePasswordRecovery,
      createApiKey,
      listApiKeys,
      getApiKey,
      revokeApiKey,
    ];
    const authSuccessStatuses = [
      '200', '200', '200', '200', '201', '200', '200', '200', '201', '200',
      '200', '200', '200', '200', '200', '201', '200', '200', '200',
    ];
    const publicAuthOperations = new Set([
      login,
      refresh,
      logout,
      completePasswordRecovery,
    ]);
    for (let index = 0; index < authOperations.length; index += 1) {
      const operation = authOperations[index];
      expect(operation.responses).toHaveProperty(authSuccessStatuses[index]);
      expect(operation.responses[authSuccessStatuses[index]]
        .content['application/json'].schema).toBeDefined();
      if (publicAuthOperations.has(operation)) {
        expect(operation.security).toBeUndefined();
      } else {
        expect(operation.security).toContainEqual({ bearer: [] });
        expect(operation.responses).toHaveProperty('401');
        expect(operation.responses).toHaveProperty('403');
      }
    }
  });
});
