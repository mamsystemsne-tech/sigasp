#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const registry = path.join(root, "apps/web/lib/api-routes.js");
const client = path.join(root, "apps/web/lib/api.js");

const errors = [];
if (!fs.existsSync(registry)) errors.push("Missing canonical API route registry");
if (!fs.existsSync(client)) errors.push("Missing canonical API client");

const scanRoots = [
  path.join(root, "apps/web/app"),
  path.join(root, "apps/web/components"),
  path.join(root, "apps/web/lib"),
];

const forbidden = [
  "localhost:3001/api",
  "localhost:8000/api/",
  "localhost:3101/api",
];

for (const dir of scanRoots) {
  if (!fs.existsSync(dir)) continue;
  const walk = (p) => {
    for (const entry of fs.readdirSync(p, { withFileTypes: true })) {
      const f = path.join(p, entry.name);
      if (entry.isDirectory()) walk(f);
      else if (/\.(js|jsx|ts|tsx|mjs)$/.test(entry.name)) {
        const text = fs.readFileSync(f, "utf8");
        for (const token of forbidden) {
          if (text.includes(token)) errors.push(`Forbidden endpoint literal ${token}: ${path.relative(root, f)}`);
        }
      }
    }
  };
  walk(dir);
}

if (errors.length) {
  console.error("V041.3 API CONTRACT AUDIT: FAIL");
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}
console.log("V041.3 API CONTRACT AUDIT: PASS (static contract checks)");
