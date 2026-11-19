import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const auditDir = path.join(root, 'docs', 'audit');
fs.mkdirSync(auditDir, { recursive: true });

const exists = (relativePath) => fs.existsSync(path.join(root, relativePath));
const forbidden = ['node_modules', '.next', 'coverage', 'test-results', 'playwright-report', '.env'];
const structure = {
  web: exists('apps/web'),
  api: exists('apps/api'),
  templateRuntimeAbsent: !exists('template'),
  mockRoutesAbsent: !exists('apps/web/app/api/mock') && !exists('apps/web/app/mock'),
};
const packageHygiene = Object.fromEntries(forbidden.map((entry) => [entry, !exists(entry)]));
const navigationSource = fs.readFileSync(path.join(root, 'apps', 'web', 'lib', 'navigation.js'), 'utf8');
const sidebarSource = fs.readFileSync(path.join(root, 'apps', 'web', 'components', 'layout', 'Sidebar.jsx'), 'utf8');
const navigationIcons = [...navigationSource.matchAll(/icon:\s*'([^']+)'/g)].map((match) => match[1]);
const iconMap = sidebarSource.match(/const icons = \{([\s\S]*?)\};/)?.[1] || '';
const resolvedIcons = new Set([...iconMap.matchAll(/\b([A-Z][A-Za-z0-9]+)\b/g)].map((match) => match[1]));
const unresolvedIcons = [...new Set(navigationIcons.filter((icon) => !resolvedIcons.has(icon)))];
let assets = { checked: 0, missing: ['check-assets.mjs not executed'] };
try {
  const output = execFileSync(process.execPath, [path.join(root, 'scripts', 'check-assets.mjs')], { cwd: root, encoding: 'utf8' });
  assets = JSON.parse(output);
} catch (error) {
  try { assets = JSON.parse(error.stdout); } catch { /* preserve a useful failure below */ }
}
const requiredDocs = [
  'docs/audit/POST-AUDIT-INVENTORY.md',
  'docs/audit/TEMPLATE-LEGACY-MIGRATION.md',
  'docs/audit/RUNTIME-MOCK-AUDIT.md',
  'docs/security/SECURITY-AUDIT.md',
  'docs/codex/TASK-101-120.md',
];
const result = {
  generatedAt: new Date().toISOString(),
  structure,
  packageHygiene,
  assets,
  navigation: { totalIcons: navigationIcons.length, unresolvedIcons },
  documentation: Object.fromEntries(requiredDocs.map((document) => [document, exists(document)])),
};
const failures = [
  ...Object.entries(structure).filter(([, value]) => !value).map(([key]) => `structure.${key}`),
  ...Object.entries(packageHygiene).filter(([, value]) => !value).map(([key]) => `package.${key}`),
  ...(assets.missing || []).map((entry) => `asset.${entry.asset || entry}`),
  ...unresolvedIcons.map((icon) => `navigation.${icon}`),
  ...Object.entries(result.documentation).filter(([, value]) => !value).map(([key]) => `documentation.${key}`),
];
result.status = failures.length === 0 ? 'PASS' : 'PARTIAL';
result.failures = failures;
fs.writeFileSync(path.join(auditDir, 'FINAL-AUDIT.json'), `${JSON.stringify(result, null, 2)}\n`);
const lines = [
  '# Final audit',
  '',
  `- Generated: ${result.generatedAt}`,
  `- Status: **${result.status}**`,
  `- Assets checked: ${assets.checked}`,
  `- Broken assets: ${(assets.missing || []).length}`,
  `- Unresolved navigation icons: ${unresolvedIcons.length}`,
  '',
  '## Findings',
  ...(failures.length ? failures.map((failure) => `- FAIL: ${failure}`) : ['- PASS: no findings']),
];
fs.writeFileSync(path.join(auditDir, 'FINAL-AUDIT.md'), `${lines.join('\n')}\n`);
console.log(JSON.stringify(result, null, 2));
if (failures.length > 0) process.exitCode = 1;
