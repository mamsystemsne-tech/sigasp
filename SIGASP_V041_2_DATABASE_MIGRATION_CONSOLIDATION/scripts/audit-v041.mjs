
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const forbidden = [];
const scan = (dir) => {
  for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
    if (['node_modules','.next','.git'].includes(entry.name)) continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) scan(p);
    else if (entry.name === '.env' || entry.name === 'debug.log') forbidden.push(path.relative(root,p));
  }
};
scan(root);
if (forbidden.length) {
  console.error('V041 audit FAIL:', forbidden);
  process.exit(1);
}
for (const required of [
  'apps/web/app/sigasp/page.jsx',
  'apps/web/components/layout/AppShell.jsx',
  'apps/web/components/layout/Sidebar.jsx',
  'apps/web/components/layout/Topbar.jsx',
  'apps/api/src/routes/index.js',
  'docs/v041/V041_AUDIT_REPORT.md',
  'PROJECT_MANIFEST_V041.json'
]) {
  if (!fs.existsSync(path.join(root, required))) {
    console.error('Missing:', required);
    process.exit(1);
  }
}
console.log('V041 static audit PASS');
