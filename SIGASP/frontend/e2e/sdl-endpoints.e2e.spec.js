import { expect, test } from '@playwright/test';

// Helper function to get auth token
async function getAuthToken(request) {
  const response = await request.post('http://localhost:3000/api/auth/login', {
    data: {
      email: 'admin@sigasp.local',
      password: 'Admin123!'
    }
  });

  const data = await response.json();
  return data.token;
}

// Test SDL module endpoints directly
test('SDL: GET /api/supply-chain returns data', async ({ request }) => {
  const token = await getAuthToken(request);
  
  const response = await request.get('http://localhost:3000/api/supply-chain', {
    headers: { Authorization: `Bearer ${token}` }
  });

  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data).toHaveProperty('module');
  expect(data.module).toBe('supply-chain');
  expect(data).toHaveProperty('items');
});

test('SDL: GET /api/notifications returns data', async ({ request }) => {
  const token = await getAuthToken(request);
  
  const response = await request.get('http://localhost:3000/api/notifications', {
    headers: { Authorization: `Bearer ${token}` }
  });

  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data).toHaveProperty('module');
  expect(data).toHaveProperty('items');
});

test('SDL: GET /api/finance returns data', async ({ request }) => {
  const token = await getAuthToken(request);
  
  const response = await request.get('http://localhost:3000/api/finance', {
    headers: { Authorization: `Bearer ${token}` }
  });

  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data).toHaveProperty('module');
  expect(data.module).toBe('Finance');
});

test('SDL: GET /api/workflows returns data', async ({ request }) => {
  const token = await getAuthToken(request);
  
  const response = await request.get('http://localhost:3000/api/workflows', {
    headers: { Authorization: `Bearer ${token}` }
  });

  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data).toHaveProperty('status');
  expect(data.status).toBe('success');
});

test('SDL: GET /api/accounting returns module info', async ({ request }) => {
  const token = await getAuthToken(request);
  
  const response = await request.get('http://localhost:3000/api/accounting', {
    headers: { Authorization: `Bearer ${token}` }
  });

  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data).toHaveProperty('module');
  expect(data.module).toBe('Accounting');
});

test('SDL: GET /api/compliance returns module info', async ({ request }) => {
  const token = await getAuthToken(request);
  
  const response = await request.get('http://localhost:3000/api/compliance', {
    headers: { Authorization: `Bearer ${token}` }
  });

  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data).toHaveProperty('module');
  expect(data.module).toBe('Compliance');
});

test('SDL: GET /api/quotes returns paginated data', async ({ request }) => {
  const token = await getAuthToken(request);
  
  const response = await request.get('http://localhost:3000/api/quotes', {
    headers: { Authorization: `Bearer ${token}` }
  });

  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data).toHaveProperty('data');
  expect(data).toHaveProperty('pagination');
});

test('SDL: GET /api/programs returns data', async ({ request }) => {
  const token = await getAuthToken(request);
  
  const response = await request.get('http://localhost:3000/api/programs', {
    headers: { Authorization: `Bearer ${token}` }
  });

  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data).toBeTruthy();
});

test('SDL: GET /api/suppliers returns data', async ({ request }) => {
  const token = await getAuthToken(request);
  
  const response = await request.get('http://localhost:3000/api/suppliers', {
    headers: { Authorization: `Bearer ${token}` }
  });

  expect(response.status()).toBe(200);
});

test('SDL: GET /api/stock/entries returns data', async ({ request }) => {
  const token = await getAuthToken(request);
  
  const response = await request.get('http://localhost:3000/api/stock/entries', {
    headers: { Authorization: `Bearer ${token}` }
  });

  expect(response.status()).toBe(200);
  const data = await response.json();
  // Can be array or object with items property
  expect(Array.isArray(data) || data.items).toBeTruthy();
});

