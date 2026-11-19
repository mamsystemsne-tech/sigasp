import fs from 'node:fs';
import path from 'node:path';

const out = path.resolve('reports/v042');
fs.mkdirSync(out, { recursive: true });

const checks = [
  {
    id: 'DATABASE_URL',
    status: process.env.DATABASE_URL ? 'READY' : 'BLOCKED',
    detail: process.env.DATABASE_URL
      ? 'DATABASE_URL is present in the execution environment.'
      : 'DATABASE_URL is missing; live PostgreSQL validation cannot start.'
  },
  {
    id: 'NODE',
    status: 'READY',
    detail: process.version
  }
];

const result = {
  campaign: 'V042.1',
  generated_at: new Date().toISOString(),
  status: checks.some(x => x.status === 'BLOCKED') ? 'BLOCKED' : 'READY',
  checks
};

fs.writeFileSync(
  path.join(out, 'runtime-preflight.json'),
  JSON.stringify(result, null, 2) + '\n'
);

console.log(JSON.stringify(result, null, 2));
