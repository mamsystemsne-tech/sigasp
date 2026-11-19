import fs from 'node:fs';
import path from 'node:path';

const out = path.resolve('reports/v042');
fs.mkdirSync(out, { recursive: true });

const files = [];
for (const base of ['apps/api', '10_SQL', 'docs']) {
  const dir = path.resolve(base);
  if (!fs.existsSync(dir)) continue;
  const stack = [dir];
  while (stack.length) {
    const d = stack.pop();
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) stack.push(p);
      else if (/\.(sql|js|json|md)$/i.test(e.name)) files.push(p);
    }
  }
}

const findings = [];
const patterns = [/TO_VALIDATE/i, /_TO_VALIDATE/i, /PLACEHOLDER/i, /STOCK_TO_VALIDATE/i];
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');
  for (const pattern of patterns) {
    if (pattern.test(text)) findings.push({ file: path.relative(process.cwd(), f), pattern: pattern.source });
  }
}

const result = {
  campaign: 'V042.2',
  generated_at: new Date().toISOString(),
  scanned_files: files.length,
  status: findings.length ? 'FAIL' : 'PASS',
  findings
};

fs.writeFileSync(
  path.join(out, 'syscohada-integrity.json'),
  JSON.stringify(result, null, 2) + '\n'
);
console.log(JSON.stringify(result, null, 2));
