import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const output = path.resolve(root, process.argv[2] || "TEMPLATE-v1.0.0-FINAL.zip");
const stage = fs.mkdtempSync(path.join(os.tmpdir(), "template-package-"));
const packageRoot = path.join(stage, "TEMPLATE");
const excludedDirectories = new Set([".git", ".next", ".swc", "node_modules", "coverage", "test-results", "playwright-report", "release", "template", "Gull-layout-sidebar-large", "Gull-layout-sidebar-compact", ".migration"]);
const excludedFiles = new Set([".env", "AGENT copy.md", "{console.error(e)"]);
const shouldExclude = (relative) => {
  const parts = relative.split(path.sep);
  const name = parts.at(-1);
  return parts.some((part) => excludedDirectories.has(part)) || excludedFiles.has(name) || /^\.env\./i.test(name) || /\.log$/i.test(name) || /^tmp-/i.test(name) || /^temp-/i.test(name) || /\.(zip|tar|tgz|gz)$/i.test(name);
};
const copy = (source, relative = "") => {
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const next = path.join(relative, entry.name);
    if (shouldExclude(next)) continue;
    const from = path.join(source, entry.name);
    const to = path.join(packageRoot, next);
    if (entry.isDirectory()) { fs.mkdirSync(to, { recursive: true }); copy(from, next); }
    else if (entry.isFile()) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); }
  }
};
try {
  copy(root);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.rmSync(output, { force: true });
  const quote = (value) => `'${value.replaceAll("'", "''")}'`;
  const zipScript = `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory(${quote(stage)}, ${quote(output)}, [System.IO.Compression.CompressionLevel]::Optimal, $false)`;
  execFileSync("powershell", ["-NoProfile", "-Command", zipScript], { stdio: "inherit" });
  execFileSync(process.execPath, [path.join(root, "scripts", "audit-package.mjs"), output], { cwd: root, stdio: "inherit" });
  console.log(`Created ${path.relative(root, output)}`);
} finally {
  fs.rmSync(stage, { recursive: true, force: true });
}
