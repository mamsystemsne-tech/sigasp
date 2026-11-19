import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const sqlDir = path.join(root, '10_SQL');
const migDir = path.join(root, 'apps/api/migrations');

if (!fs.existsSync(sqlDir) || !fs.existsSync(migDir)) {
  console.error('DB audit FAIL: expected SQL and migrations directories are missing');
  process.exit(1);
}
const sql = fs.readdirSync(sqlDir).filter(x => x.endsWith('.sql'));
const migrations = fs.readdirSync(migDir).filter(x => x.endsWith('.js'));
console.log(JSON.stringify({
  status: 'STATIC_CHECK',
  canonicalSqlFiles: sql,
  migrationFiles: migrations,
  note: 'Structural equivalence requires a live PostgreSQL execution.'
}, null, 2));
