import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const out = path.resolve('reports/v042');
fs.mkdirSync(out, { recursive: true });

const environment = {
  generated_at: new Date().toISOString(),
  node: process.version,
  platform: process.platform,
  arch: process.arch,
  hostname: os.hostname(),
  ci: Boolean(process.env.CI),
  database_url_present: Boolean(process.env.DATABASE_URL)
};

fs.writeFileSync(
  path.join(out, 'environment.json'),
  JSON.stringify(environment, null, 2) + '\n'
);
console.log(JSON.stringify(environment, null, 2));
