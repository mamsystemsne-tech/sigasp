import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const archivePath = path.resolve(root, process.argv[2] || "TEMPLATE-v1.0.0-FINAL.zip");
const auditDirectory = path.join(root, "docs", "audit");
fs.mkdirSync(auditDirectory, { recursive: true });

if (!fs.existsSync(archivePath)) {
  console.error(`PACKAGE AUDIT = FAIL\nArchive not found: ${archivePath}`);
  process.exit(1);
}

const listArchiveEntries = (zipPath) => {
  const escapedPath = zipPath.replaceAll("'", "''");
  const script = [
    "Add-Type -AssemblyName System.IO.Compression.FileSystem",
    `$zip = [System.IO.Compression.ZipFile]::OpenRead('${escapedPath}')`,
    "try { $zip.Entries | ForEach-Object { $_.FullName } | ConvertTo-Json -Compress } finally { $zip.Dispose() }",
  ].join("; ");
  const output = execFileSync("powershell", ["-NoProfile", "-Command", script], { encoding: "utf8" }).trim();
  if (!output) return [];
  const parsed = JSON.parse(output);
  return Array.isArray(parsed) ? parsed : [parsed];
};

const entries = listArchiveEntries(archivePath)
  .map((entry) => entry.replaceAll("\\", "/"))
  .filter((entry) => entry && !entry.endsWith("/"));
const normalized = entries.map((entry) => entry.replace(/^TEMPLATE\//, ""));
const forbiddenPatterns = [
  { name: "dependencies", test: /(^|\/)(node_modules|\.next|\.swc|coverage|test-results|playwright-report)(\/|$)/i },
  { name: "environment", test: /(^|\/)\.env(?:\.[^/]+)?$/i },
  { name: "logs", test: /\.log$/i },
  { name: "temporary", test: /(^|\/)(tmp-|temp-)/i },
  { name: "nested archive", test: /\.(zip|tar|tgz|gz)$/i },
  { name: "legacy runtime", test: /^(template|Gull-layout-sidebar-large|Gull-layout-sidebar-compact)\//i },
];
const forbiddenFiles = normalized.filter((entry) => forbiddenPatterns.some((rule) => rule.test.test(entry)));
const secretFiles = normalized.filter((entry) => /(^|\/)(?:[^/]*secret[^/]*|[^/]*credential[^/]*|id_rsa)$/i.test(entry));
const runtimeMockFiles = normalized.filter((entry) => /^(apps\/(web|api)\/.*(?:mock|fixture|dummy|fake))/i.test(entry));
const expectedRoots = ["apps/web/", "apps/api/", "assets/", "docs/", "scripts/", ".github/", "AGENT.md", "AGENTS.md", "README.md", "package.json", "package-lock.json", "docker-compose.yml"];
const missingStructure = expectedRoots.filter((entry) => !normalized.some((file) => file === entry || file.startsWith(entry)));
const docs = ["README.md", "AGENT.md", "AGENTS.md", "docs/API-CONTRACTS.md"].filter((entry) => !normalized.includes(entry));
const assets = normalized.filter((entry) => entry.startsWith("assets/") || entry.startsWith("apps/web/public/") || entry.startsWith("apps/web/public/gull-assets/"));
const report = {
  project: "TEMPLATE",
  archive: path.relative(root, archivePath),
  generatedAt: new Date().toISOString(),
  files: entries.length,
  checks: {
    forbiddenFiles,
    secretFiles,
    runtimeMockFiles,
    missingStructure,
    missingDocumentation: docs,
    assets: { count: assets.length, present: assets.length > 0 },
  },
};
const failures = [
  ...forbiddenFiles.map((entry) => `forbidden file: ${entry}`),
  ...secretFiles.map((entry) => `potential secret file: ${entry}`),
  ...runtimeMockFiles.map((entry) => `runtime mock: ${entry}`),
  ...missingStructure.map((entry) => `missing structure: ${entry}`),
  ...docs.map((entry) => `missing documentation: ${entry}`),
  ...(assets.length ? [] : ["no packaged assets found"]),
];
report.status = failures.length === 0 ? "PASS" : "FAIL";
report.failures = failures;
fs.writeFileSync(path.join(auditDirectory, "PACKAGE-AUDIT.json"), `${JSON.stringify(report, null, 2)}\n`);
const markdown = [
  "# Package audit",
  "",
  `- Archive: \`${report.archive}\``,
  `- Generated: ${report.generatedAt}`,
  `- Files inspected: ${report.files}`,
  `- Status: **${report.status}**`,
  "",
  "## Findings",
  ...(failures.length ? failures.map((failure) => `- FAIL: ${failure}`) : ["- PASS: package structure, documentation and assets are valid."]),
].join("\n");
fs.writeFileSync(path.join(auditDirectory, "PACKAGE-AUDIT.md"), `${markdown}\n`);
console.log(`PACKAGE AUDIT = ${report.status}`);
if (failures.length) process.exitCode = 1;
