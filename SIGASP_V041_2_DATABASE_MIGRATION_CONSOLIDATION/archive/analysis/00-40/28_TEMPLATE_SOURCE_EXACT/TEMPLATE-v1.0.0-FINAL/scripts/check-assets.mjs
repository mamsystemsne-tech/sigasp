import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const sourceRoots = [
  path.join(root, 'apps', 'web', 'app'),
  path.join(root, 'apps', 'web', 'components'),
  path.join(root, 'apps', 'web', 'features'),
  path.join(root, 'apps', 'web', 'lib'),
];
const extensions = new Set(['.js', '.jsx', '.ts', '.tsx']);
const assetPattern = /["'`]\/(?:gull-assets\/)?(?:images|icons|fonts|styles)\/[^"'`\s)]+/g;
const publicRoot = path.join(root, 'apps', 'web', 'public');
const checked = [];
const missing = [];

function walk(directory) {
  if (!fs.existsSync(directory)) return;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(filePath);
    else if (extensions.has(path.extname(entry.name))) inspect(filePath);
  }
}

function inspect(filePath) {
  const source = fs.readFileSync(filePath, 'utf8');
  for (const match of source.matchAll(assetPattern)) {
    const rawPath = match[0].slice(1).replace(/^\/+/, '');
    const assetPath = rawPath.startsWith('gull-assets/') ? rawPath : `gull-assets/${rawPath}`;
    const absolutePath = path.join(publicRoot, ...assetPath.split('/'));
    const relativeFile = path.relative(root, filePath).replaceAll(path.sep, '/');
    checked.push({ file: relativeFile, asset: `/${assetPath}` });
    if (!fs.existsSync(absolutePath)) missing.push({ file: relativeFile, asset: `/${assetPath}` });
  }
}

sourceRoots.forEach(walk);
console.log(JSON.stringify({ checked: checked.length, missing }, null, 2));
if (missing.length > 0) process.exitCode = 1;
