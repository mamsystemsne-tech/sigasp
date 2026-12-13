'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const packageName = 'sigasp-platform-2.0.0';
const output = path.resolve(process.argv[2] || path.join(root, 'release', `${packageName}.zip`));
const excludedDirectories = new Set([
  '.git', '.aws', '.codex', '.agents', 'node_modules', 'coverage', 'dist',
  'release', 'test', 'e2e', 'test-results', '.next',
]);
const projectRootEntries = new Set([
  '.dockerignore', '.env.example', '.gitignore', '.github', 'AGENTS.md',
  'README.md', 'apps', 'docker', 'docker-compose.yml', 'docs', 'package-lock.json',
  'package.json', 'packages', 'scripts', 'START-MVP.bat',
]);

function shouldExclude(relativePath, entryName) {
  if (excludedDirectories.has(entryName)) return true;
  if (/^\.env(?:\.|$)/i.test(entryName) && entryName !== '.env.example') return true;
  if (/\.(?:test|spec)\.[^.]+$/i.test(entryName)) return true;
  if (/\.(?:zip|log)$/i.test(entryName)) return true;
  if (relativePath.split(path.sep).some((part) => excludedDirectories.has(part))) return true;
  return false;
}

function copyProject(sourceDirectory, destinationDirectory, relativeDirectory = '') {
  fs.mkdirSync(destinationDirectory, { recursive: true });
  for (const entry of fs.readdirSync(sourceDirectory, { withFileTypes: true })) {
    if (!relativeDirectory && !projectRootEntries.has(entry.name)) continue;
    const relativePath = path.join(relativeDirectory, entry.name);
    if (shouldExclude(relativePath, entry.name)) continue;

    const sourcePath = path.join(sourceDirectory, entry.name);
    const destinationPath = path.join(destinationDirectory, entry.name);
    if (entry.isDirectory()) {
      copyProject(sourcePath, destinationPath, relativePath);
    } else if (entry.isFile()) {
      fs.copyFileSync(sourcePath, destinationPath);
    }
  }
}

function psQuote(value) {
  return `'${value.replace(/'/g, "''")}'`;
}

function main() {
  if (path.extname(output).toLowerCase() !== '.zip') {
    throw new Error('Le fichier de sortie doit avoir l’extension .zip.');
  }

  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'sigasp-package-'));
  const stagedProject = path.join(temporaryDirectory, packageName);

  try {
    copyProject(root, stagedProject);
    fs.mkdirSync(path.dirname(output), { recursive: true });

    const command = [
      `$source = ${psQuote(stagedProject)}`,
      `$destination = ${psQuote(output)}`,
      'Compress-Archive -Path $source -DestinationPath $destination -CompressionLevel Optimal -Force',
    ].join('; ');
    const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], {
      encoding: 'utf8',
      windowsHide: true,
    });

    if (result.error) throw result.error;
    if (result.status !== 0) {
      throw new Error((result.stderr || result.stdout || 'Compress-Archive a échoué.').trim());
    }

    console.log(`Archive créée : ${output}`);
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
}

try {
  main();
} catch (error) {
  console.error(`Échec de création du ZIP : ${error.message}`);
  process.exitCode = 1;
}
