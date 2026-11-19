import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const result = {
  campaign: 'V042.3',
  generated_at: new Date().toISOString(),
  status: 'PASS',
  checks: []
};

const files = [];
for (const base of ['apps/api', 'apps/web']) {
  const dir = path.resolve(root, base);
  if (!fs.existsSync(dir)) continue;
  const stack = [dir];
  while (stack.length) {
    const d = stack.pop();
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) stack.push(p);
      else if (/\.(js|jsx|ts|tsx|json)$/i.test(e.name)) files.push(p);
    }
  }
}

let legacy = [];
for (const f of files) {
  const t = fs.readFileSync(f, 'utf8');
  if (/localhost:\d+\/api(?!\/v1)/.test(t) || /['"`]\/api\/(?!v1)/.test(t)) {
    legacy.push(path.relative(root, f));
  }
}

result.checks.push({
  id: 'canonical-api-prefix',
  status: legacy.length ? 'FAIL' : 'PASS',
  legacy_references: legacy
});

fs.mkdirSync(path.resolve('reports/v042'), { recursive: true });
fs.writeFileSync(
  path.resolve('reports/v042/frontend-api-alignment.json'),
  JSON.stringify(result, null, 2) + '\n'
);
console.log(JSON.stringify(result, null, 2));
