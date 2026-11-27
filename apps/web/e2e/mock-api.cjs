'use strict';

const http = require('node:http');

const webOrigin = process.env.MOCK_WEB_ORIGIN || 'http://localhost:3101';
const tenantId = '11111111-1111-4111-8111-111111111111';
const userId = '22222222-2222-4222-8222-222222222222';
const orderId = '33333333-3333-4333-8333-333333333333';
const orderLineId = '44444444-4444-4444-8444-444444444444';
const productId = '55555555-5555-4555-8555-555555555555';
const locationId = '66666666-6666-4666-8666-666666666666';
const stockEntryId = '77777777-7777-4777-8777-777777777777';

const permissions = [
  'procurement:orders:read',
  'procurement:receipts:read',
  'procurement:receipts:create',
  'stock:read',
];

function respond(response, status, payload) {
  response.writeHead(status, {
    'Access-Control-Allow-Origin': webOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Content-Type': 'application/json; charset=utf-8',
    Vary: 'Origin',
  });
  response.end(payload === null ? '' : JSON.stringify(payload));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.setEncoding('utf8');
    request.on('data', (chunk) => {
      body += chunk;
    });
    request.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
    request.on('error', reject);
  });
}

function paginated(items) {
  return {
    items,
    page: 1,
    pageSize: 25,
    totalItems: items.length,
    totalPages: 1,
  };
}

const orderListItem = {
  id: orderId,
  requestId: '88888888-8888-4888-8888-888888888888',
  quoteId: '99999999-9999-4999-8999-999999999999',
  supplierId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  orderNumber: 'BC-2026-001',
  currency: 'XOF',
  totalAmount: '12.0000',
  createdAt: '2026-11-25T10:00:00.000Z',
};

const order = {
  ...orderListItem,
  supplierCode: 'FOURN-001',
  supplierName: 'Fournisseur de démonstration',
  idempotencyKey: 'mock-order-idempotency-key',
  createdBy: userId,
  lines: [{
    id: orderLineId,
    requestLineId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    productId,
    lineNumber: 1,
    description: 'Carton de fournitures',
    quantity: '5.000',
    unit: 'unit',
    unitPrice: '12.0000',
  }],
};

const location = {
  id: locationId,
  warehouse_id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  warehouse_code: 'DEPOT-01',
  code: 'R-01',
  name: 'Réserve principale',
  is_active: true,
  is_virtual: false,
};

const recoveryCodes = [
  'A1B2-C3D4-E5F6-A7B8-C9D0',
  'B1C2-D3E4-F5A6-B7C8-D9E0',
  'C1D2-E3F4-A5B6-C7D8-E9F0',
  'D1E2-F3A4-B5C6-D7E8-F9A0',
  'E1F2-A3B4-C5D6-E7F8-A9B0',
  'F1A2-B3C4-D5E6-F7A8-B9C0',
  '1A2B-3C4D-5E6F-7A8B-9C0D',
  '2A3B-4C5D-6E7F-8A9B-0C1D',
  '3A4B-5C6D-7E8F-9A0B-1C2D',
  '4A5B-6C7D-8E9F-0A1B-2C3D',
];

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  if (request.method === 'OPTIONS') {
    respond(response, 204, null);
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/health') {
    respond(response, 200, { status: 'ok' });
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/auth/login') {
    const body = await readJson(request);
    const isMfaEnrollment = body.email === 'mfa@example.test';
    const isViewer = body.email === 'viewer@example.test';
    respond(response, 200, {
      accessToken: 'mock-access-token',
      expiresIn: 300,
      refreshToken: 'mock-refresh-token',
      refreshExpiresAt: '2026-12-09T10:00:00.000Z',
      mfaEnrollmentRequired: isMfaEnrollment,
      user: {
        id: userId,
        tenantId,
        email: body.email,
        displayName: isViewer ? 'Lecteur de démonstration' : 'Agent de démonstration',
        roles: [isViewer ? 'PROCUREMENT_MANAGER' : 'PROCUREMENT_MANAGER'],
        permissions: isViewer
          ? ['procurement:orders:read', 'procurement:receipts:read']
          : permissions,
      },
    });
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/auth/logout') {
    respond(response, 200, { loggedOut: true });
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/auth/mfa/enrollment') {
    await readJson(request);
    respond(response, 200, {
      secret: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',
      provisioningUri: 'otpauth://totp/SIGASP?secret=ABCDEFGHIJKLMNOPQRSTUVWXYZ234567&issuer=SIGASP',
      enrollmentExpiresAt: new Date(Date.now() + 300_000).toISOString(),
    });
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/auth/mfa/enable') {
    await readJson(request);
    respond(response, 200, { enabled: true, recoveryCodes });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/procurement/orders') {
    respond(response, 200, paginated([orderListItem]));
    return;
  }

  if (request.method === 'GET' && url.pathname === `/api/v1/procurement/orders/${orderId}`) {
    respond(response, 200, order);
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/procurement/receipts') {
    respond(response, 200, paginated([]));
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/stock/locations') {
    respond(response, 200, paginated([location]));
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/lots') {
    respond(response, 200, paginated([]));
    return;
  }

  if (request.method === 'POST'
    && url.pathname === `/api/v1/procurement/orders/${orderId}/receipts`) {
    const body = await readJson(request);
    respond(response, 201, {
      id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      purchaseOrderId: orderId,
      receiptNumber: body.receiptNumber,
      receivedOn: body.receivedOn,
      idempotencyKey: body.idempotencyKey,
      notes: body.notes,
      createdBy: userId,
      createdAt: new Date().toISOString(),
      lines: body.lines.map((line) => ({
        id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
        purchaseOrderLineId: line.purchaseOrderLineId,
        quantityReceived: line.quantityReceived,
        stockEntryId: line.locationId ? stockEntryId : null,
        locationId: line.locationId || null,
        lotId: line.lotId || null,
      })),
    });
    return;
  }

  respond(response, 404, { code: 'NOT_FOUND', message: 'Route de test inconnue.' });
});

server.on('error', (error) => {
  process.stderr.write(`Mock API indisponible: ${error.message}\n`);
  process.exitCode = 1;
});

const port = Number(process.env.MOCK_API_PORT || 3100);
server.listen(port, '127.0.0.1', () => {
  process.stdout.write(`Mock API E2E prête sur 127.0.0.1:${port}\n`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
