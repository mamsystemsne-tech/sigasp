const bcrypt = require('bcryptjs');

process.env.NODE_ENV = 'test';

const app = require('../src/app');

const resetCandidateTables = [
  'sales_credit_notes',
  'sales_invoices',
  'sales_returns',
  'sales_delivery_lines',
  'sales_deliveries',
  'sales_order_lines',
  'sales_orders',
  'sales_quotation_lines',
  'sales_quotations',
  'price_lists',
  'customer_contacts',
  'customers',
  'customer_groups',
  'products',
  'suppliers',
  'users',
  'organizations'
];

async function resetDatabase(db) {
  const existingTables = [];

  for (const tableName of resetCandidateTables) {
    if (await db.schema.hasTable(tableName)) {
      existingTables.push(tableName);
    }
  }

  if (existingTables.length) {
    if (db.client.config.client === 'sqlite3' || db.client.config.client === 'better-sqlite3') {
      for (const tableName of existingTables) {
        await db(tableName).del();
      }
      for (const tableName of existingTables) {
        await db.raw(`DELETE FROM sqlite_sequence WHERE name='${tableName}'`);
      }
    } else {
      await db.raw(
        `TRUNCATE TABLE ${existingTables.map((tableName) => `"${tableName}"`).join(', ')} RESTART IDENTITY CASCADE`
      );
    }
  }
}

async function seedBaseData(db) {
  const passwordHash = await bcrypt.hash('Admin123!', 12);

  const [organization] = await db('organizations')
    .insert({
      name: 'SIGASP Sales Org',
      country: 'NE',
      plan: 'BASIC',
      subscription_status: 'ACTIVE'
    })
    .returning(['id']);

  await db('users').insert({
    full_name: 'Administrateur SIGASP',
    email: 'sales-admin@sigasp.local',
    password_hash: passwordHash,
    role: 'ADMIN',
    organization_id: organization.id
  });

  const [product] = await db('products')
    .insert({
      sku: 'PRD-SALES-001',
      name: 'Test Product Sales',
      description: 'Produit pour tests sales',
      unit: 'piece',
      unit_price: 100,
      reorder_level: 1,
      organization_id: organization.id
    })
    .returning(['id']);

  return { organization, product };
}

async function loginAsAdmin() {
  const response = await app.inject({
    method: 'POST',
    url: '/api/auth/login',
    payload: {
      email: 'sales-admin@sigasp.local',
      password: 'Admin123!'
    }
  });

  expect(response.statusCode).toBe(200);
  return response.json().token;
}

describe('sales integration', () => {
  let seededData;

  beforeAll(async () => {
    await app.ready();
    await app.db.migrate.latest();
  });

  beforeEach(async () => {
    await resetDatabase(app.db);
    seededData = await seedBaseData(app.db);
  });

  afterAll(async () => {
    await app.close();
  });

  it('supports the sales workflow through customer, quotation, order, delivery, invoice and credit note', async () => {
    const token = await loginAsAdmin();
    const headers = { authorization: `Bearer ${token}` };

    const customerResponse = await app.inject({
      method: 'POST',
      url: '/api/sales/customers',
      headers,
      payload: {
        code: 'CUST-001',
        name: 'Test Customer'
      }
    });

    expect(customerResponse.statusCode).toBe(201);
    const customer = customerResponse.json();
    expect(customer.code).toBe('CUST-001');

    const quotationResponse = await app.inject({
      method: 'POST',
      url: '/api/sales/quotations',
      headers,
      payload: {
        customerId: customer.id,
        reference: 'Q-001',
        items: [{ productId: seededData.product.id, quantity: 2, unitPrice: 100 }]
      }
    });

    expect(quotationResponse.statusCode).toBe(201);
    const quotation = quotationResponse.json();
    expect(quotation.reference).toBe('Q-001');
    expect(quotation.items).toHaveLength(1);

    const orderResponse = await app.inject({
      method: 'POST',
      url: '/api/sales/sales-orders',
      headers,
      payload: {
        customerId: customer.id,
        quotationId: quotation.id,
        reference: 'SO-001',
        items: [{ productId: seededData.product.id, quantity: 2, unitPrice: 100 }]
      }
    });

    expect(orderResponse.statusCode).toBe(201);
    const order = orderResponse.json();
    expect(order.reference).toBe('SO-001');

    const deliveryResponse = await app.inject({
      method: 'POST',
      url: '/api/sales/deliveries',
      headers,
      payload: {
        salesOrderId: order.id,
        reference: 'D-001',
        items: [{ productId: seededData.product.id, quantity: 2 }]
      }
    });

    expect(deliveryResponse.statusCode).toBe(201);
    const delivery = deliveryResponse.json();
    expect(delivery.reference).toBe('D-001');

    const invoiceResponse = await app.inject({
      method: 'POST',
      url: '/api/sales/sales-invoices',
      headers,
      payload: {
        customerId: customer.id,
        salesOrderId: order.id,
        reference: 'INV-001',
        invoiceDate: '2026-01-01',
        dueDate: '2026-01-31',
        status: 'DRAFT',
        totalAmount: 200,
        currency: 'USD'
      }
    });

    expect(invoiceResponse.statusCode).toBe(201);
    const invoice = invoiceResponse.json();
    expect(invoice.reference).toBe('INV-001');

    const creditNoteResponse = await app.inject({
      method: 'POST',
      url: '/api/sales/credit-notes',
      headers,
      payload: {
        customerId: customer.id,
        salesInvoiceId: invoice.id,
        reference: 'CN-001',
        amount: 50
      }
    });

    expect(creditNoteResponse.statusCode).toBe(201);
    const creditNote = creditNoteResponse.json();
    expect(creditNote.reference).toBe('CN-001');

    const orderListResponse = await app.inject({
      method: 'GET',
      url: '/api/sales/sales-orders',
      headers
    });

    expect(orderListResponse.statusCode).toBe(200);
    expect(orderListResponse.json()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: order.id, reference: 'SO-001' })
      ])
    );
  });
});
