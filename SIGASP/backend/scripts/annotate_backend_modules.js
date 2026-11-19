const fs = require('fs');
const path = require('path');

const srcRoot = path.join(__dirname, '..', 'src');
const summary = [];
const stats = { scanned: 0, annotated: 0, skipped: 0 };

function buildHeaderComment(filePath) {
  const relativePath = path.relative(srcRoot, filePath).replace(/\\/g, '/');
  const fileName = path.basename(filePath);

  if (relativePath === 'app.js') {
    return `/**\n * Application bootstrap.\n *\n * Configure le serveur Fastify, les plugins, les routes et les points de\n * santé. Ce fichier est le point d'entrée principal de l'application.\n */\n`;
  }

  if (relativePath === 'server.js') {
    return `/**\n * Server startup script.\n *\n * Initialise l'application et démarre l'instance HTTP. Ce fichier est\n * utilisé pour démarrer le serveur en environnement local ou production.\n */\n`;
  }

  if (relativePath.startsWith('plugins/')) {
    return `/**\n * Plugin initialisation pour ${fileName}.\n *\n * Fournit des décorateurs, des hooks ou des fonctionnalités transverses\n * injectées dans l'instance Fastify.\n */\n`;
  }

  if (relativePath.startsWith('common/')) {
    return `/**\n * Module utilitaire partagé : ${fileName}.\n *\n * Contient des fonctions et des services réutilisables dans l'ensemble de\n * l'application backend.\n */\n`;
  }

  if (relativePath.startsWith('config/')) {
    return `/**\n * Configuration d'environnement.\n *\n * Définit les variables de configuration et les paramètres d'exécution du\n * backend selon l'environnement actif.\n */\n`;
  }

  if (relativePath.startsWith('core/events/')) {
    return `/**\n * Core event helper: ${fileName}.\n *\n * Définit la logique des événements du système et les bus d'événement.\n */\n`;
  }

  if (relativePath === 'modules/enterpriseModuleRoutes.js') {
    return `/**\n * Factory de routes pour les modules enterprise.\n *\n * Génère des routes dynamiques exposant les ressources et workflows d'un\n * domaine spécifique.\n */\n`;
  }

  if (relativePath.startsWith('modules/')) {
    return `/**\n * Module backend : ${relativePath}.\n *\n * Ce fichier fait partie du domaine métier ou de l'API backend et doit être\n * documenté par un commentaire d'en-tête décrivant sa responsabilité.\n */\n`;
  }

  return `/**\n * Backend module : ${relativePath}.\n *\n * Documentation automatique du fichier.\n */\n`;
}

function shouldAddHeader(content) {
  const lines = content.split(/\r?\n/);
  for (let line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('/*') || trimmed.startsWith('//')) {
      return false;
    }
    return true;
  }
  return true;
}

function annotateFile(filePath) {
  stats.scanned += 1;
  const content = fs.readFileSync(filePath, 'utf8');
  if (!shouldAddHeader(content)) {
    stats.skipped += 1;
    return false;
  }

  const lines = content.split(/\r?\n/);
  let insertIndex = 0;
  if (lines[0].trim() === "'use strict';" || lines[0].trim() === '"use strict";') {
    insertIndex = 1;
  }

  const header = buildHeaderComment(filePath);
  lines.splice(insertIndex, 0, header);
  fs.writeFileSync(filePath, lines.join('\n'), 'utf8');
  stats.annotated += 1;
  return true;
}

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
      continue;
    }

    if (!entry.name.endsWith('.js')) {
      continue;
    }

    const added = annotateFile(fullPath);
    if (added) {
      summary.push({ path: path.relative(path.join(__dirname, '..'), fullPath) });
    }
  }
}

walk(srcRoot);

const docsDir = path.join(__dirname, '..', '..', 'docs');
if (!fs.existsSync(docsDir)) {
  fs.mkdirSync(docsDir, { recursive: true });
}
const docsPath = path.join(docsDir, 'BACKEND_MODULES_AUDIT.md');
const docLines = [
  '# Backend Modules Audit',
  '',
  'Ce rapport liste les fichiers backend annotés automatiquement avec des commentaires d’en-tête.',
  '',
  `Date: ${new Date().toISOString()}`,
  '',
  '## Fichiers annotés',
  ''
];

for (const item of summary) {
  docLines.push('- `' + item.path + '`');
}

if (!summary.length) {
  docLines.push('- Aucun fichier nouveau annoté.');
}

docLines.push('', '## Statistiques', '');
docLines.push(`- Fichiers scannés: ${stats.scanned}`);
docLines.push(`- Fichiers annotés: ${stats.annotated}`);
docLines.push(`- Fichiers ignorés: ${stats.skipped}`);

fs.writeFileSync(docsPath, docLines.join('\n'), 'utf8');
console.log(`Annotated ${summary.length} files and wrote ${docsPath}`);
