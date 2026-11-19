#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
const root=process.cwd(), hits=[];
function walk(d){ if(!fs.existsSync(d)) return; for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name); if(e.isDirectory()) walk(p); else if(/\.(sql|js|json|md)$/.test(e.name)){const t=fs.readFileSync(p,"utf8"); if(/_TO_VALIDATE|TO_VALIDATE|PLACEHOLDER/i.test(t)) hits.push(path.relative(root,p));}}}
walk(path.join(root,"apps")); walk(path.join(root,"10_SQL"));
console.log(JSON.stringify({phase:"V041.5",status:hits.length?"FAIL":"PASS",placeholder_files:hits},null,2));
process.exit(hits.length?1:0);
