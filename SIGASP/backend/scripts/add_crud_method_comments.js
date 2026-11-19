const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'src', 'modules');
const methodPatterns = [
  /^(\s*)(async\s+)?(list|find|get|create|update|remove|delete)([A-Z_][A-Za-z0-9_]*)?\s*\(/,
];

function titleCase(text) {
  return text
    .replace(/[-_]/g, ' ')
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function buildComment(type, moduleName) {
  switch (type) {
    case 'list':
      return [
        '/**',
        ` * Liste les enregistrements du module ${moduleName}.`,
        ' *',
        ' * Retourne la collection filtrée par organisation et état logique.',
        ' */'
      ];
    case 'find':
      return [
        '/**',
        ` * Recherche un enregistrement du module ${moduleName} par ID.`,
        ' *',
        ' * Vérifie la présence de l’enregistrement pour l’organisation donnée.',
        ' * Retourne la ligne trouvée ou null selon l’implémentation.',
        ' */'
      ];
    case 'get':
      return [
        '/**',
        ` * Retourne un enregistrement du module ${moduleName} par identifiant.`,
        ' *',
        ' * Lève une erreur si l’entité est introuvable pour l’organisation.',
        ' */'
      ];
    case 'create':
      return [
        '/**',
        ` * Crée un nouvel enregistrement dans le module ${moduleName}.`,
        ' *',
        ' * Insère les données validées en base et retourne l’entité créée.',
        ' */'
      ];
    case 'update':
      return [
        '/**',
        ` * Met à jour un enregistrement existant du module ${moduleName}.`,
        ' *',
        ' * Applique les changements au bon ID/organisation et renvoie la version mise à jour.',
        ' */'
      ];
    case 'remove':
    case 'delete':
      return [
        '/**',
        ` * Supprime ou marque comme supprimé un enregistrement du module ${moduleName}.`,
        ' *',
        ' * Vérifie l’existence avant suppression et renvoie un statut adapté.',
        ' */'
      ];
    default:
      return [
        '/**',
        ` * Méthode ${type} du module ${moduleName}.`,
        ' */'
      ];
  }
}

function shouldInsertComment(lines, index) {
  for (let i = index - 1; i >= 0; i -= 1) {
    const line = lines[i].trim();
    if (line === '') continue;
    return !line.startsWith('/**') && !line.startsWith('/*');
  }
  return true;
}

function processFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);
  const moduleName = titleCase(path.basename(path.dirname(filePath)));
  let modified = false;
  const newLines = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    let matched = null;

    for (const regex of methodPatterns) {
      const match = line.match(regex);
      if (match) {
        matched = match;
        break;
      }
    }

    if (matched) {
      const methodName = matched[3];
      const commentType = methodName.toLowerCase();
      if (shouldInsertComment(lines, i)) {
        const commentLines = buildComment(commentType, moduleName);
        newLines.push(...commentLines);
        modified = true;
      }
    }

    newLines.push(line);
  }

  if (modified) {
    fs.writeFileSync(filePath, newLines.join('\n'), 'utf8');
  }

  return modified;
}

function walkDir(dir) {
  let count = 0;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      count += walkDir(fullPath);
      continue;
    }
    if (!['service.js', 'repository.js'].includes(entry.name)) continue;
    const modified = processFile(fullPath);
    if (modified) {
      console.log(`Updated comments in ${fullPath}`);
      count += 1;
    }
  }
  return count;
}

const updatedFiles = walkDir(root);
console.log(`Total updated files: ${updatedFiles}`);
