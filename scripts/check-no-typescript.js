const fs = require('node:fs'); const path = require('node:path');
const roots = ['apps','packages']; const forbidden = new Set(['.ts','.tsx','.mts','.cts']); const hits=[];
function walk(dir){ if(!fs.existsSync(dir)) return; for(const e of fs.readdirSync(dir,{withFileTypes:true})){ if(['node_modules','dist','coverage','.next'].includes(e.name)) continue; const p=path.join(dir,e.name); if(e.isDirectory()) walk(p); else if(forbidden.has(path.extname(e.name))) hits.push(p); }}
roots.forEach(walk); if(hits.length){ console.error('Fichiers TypeScript interdits: '+hits.join(', ')); process.exit(1); } console.log('OK — aucun fichier TypeScript/TSX.');
