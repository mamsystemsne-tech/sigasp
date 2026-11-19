import fs from 'node:fs';
import path from 'node:path';

const out = path.resolve('reports/v042');
fs.mkdirSync(out, { recursive: true });

const base = process.env.SIGASP_API_BASE_URL || 'http://localhost:8000/api/v1';
const endpoints = ['/health', '/health/ready'];
const result = {
  campaign: 'V042.3',
  generated_at: new Date().toISOString(),
  base_url: base,
  status: 'BLOCKED',
  checks: []
};

for (const endpoint of endpoints) {
  const url = base.replace(/\/$/, '') + endpoint;
  try {
    const r = await fetch(url);
    const body = await r.text();
    result.checks.push({
      endpoint,
      url,
      status: r.ok ? 'PASS' : 'FAIL',
      http_status: r.status,
      body_preview: body.slice(0, 500)
    });
  } catch (e) {
    result.checks.push({
      endpoint,
      url,
      status: 'BLOCKED',
      detail: String(e.message || e)
    });
  }
}

if (result.checks.some(x => x.status === 'FAIL')) result.status = 'FAIL';
else if (result.checks.every(x => x.status === 'PASS')) result.status = 'PASS';
else result.status = 'BLOCKED';

fs.writeFileSync(
  path.join(out, 'api-runtime-validation.json'),
  JSON.stringify(result, null, 2) + '\n'
);
console.log(JSON.stringify(result, null, 2));
