const fs = require("node:fs");
const path = require("node:path");

const standaloneAppDirectory = path.join(__dirname, ".next", "standalone", "apps", "web");
const staticDirectory = path.join(__dirname, ".next", "static");
const publicDirectory = path.join(__dirname, "public");

if (!fs.existsSync(staticDirectory) || !fs.existsSync(publicDirectory)) {
  throw new Error("Build Next.js standalone and public assets are required before start.");
}

fs.mkdirSync(path.join(standaloneAppDirectory, ".next"), { recursive: true });
fs.cpSync(staticDirectory, path.join(standaloneAppDirectory, ".next", "static"), { recursive: true });
fs.cpSync(publicDirectory, path.join(standaloneAppDirectory, "public"), { recursive: true });

process.env.PORT = process.env.PORT || "3001";
process.env.HOSTNAME = process.env.HOSTNAME || "0.0.0.0";

require("./.next/standalone/apps/web/server.js");
