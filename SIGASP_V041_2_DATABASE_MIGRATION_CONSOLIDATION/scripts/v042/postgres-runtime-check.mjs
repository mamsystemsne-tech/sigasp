import fs from 'node:fs';
import path from 'node:path';

const out = path.resolve('reports/v042');
fs.mkdirSync(out, { recursive: true });

const result = {
  campaign: 'V042.2',
  generated_at: new Date().toISOString(),
  status: 'BLOCKED',
  checks: []
};

if (!process.env.DATABASE_URL) {
  result.checks.push({
    id: 'postgres.connection',
    status: 'BLOCKED',
    detail: 'DATABASE_URL is not set.'
  });
  fs.writeFileSync(path.join(out, 'db-runtime-validation.json'),
    JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}

let pg;
try {
  ({ Client: pg } = await import('pg'));
} catch {
  result.checks.push({
    id: 'postgres.driver',
    status: 'BLOCKED',
    detail: 'Node pg package is not available in the runtime.'
  });
  fs.writeFileSync(path.join(out, 'db-runtime-validation.json'),
    JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}

const client = new pg({ connectionString: process.env.DATABASE_URL });
try {
  await client.connect();
  const r = await client.query('select current_database() as database, current_user as user, version() as version');
  result.checks.push({
    id: 'postgres.connection',
    status: 'PASS',
    detail: 'PostgreSQL connection established.',
    database: r.rows[0].database,
    user: r.rows[0].user
  });
  result.status = 'PASS';
} catch (e) {
  result.checks.push({
    id: 'postgres.connection',
    status: 'FAIL',
    detail: String(e.message || e)
  });
  result.status = 'FAIL';
} finally {
  await client.end().catch(() => {});
}

fs.writeFileSync(
  path.join(out, 'db-runtime-validation.json'),
  JSON.stringify(result, null, 2) + '\n'
);
console.log(JSON.stringify(result, null, 2));
