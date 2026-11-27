import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const appRoot = process.cwd();
const nextRoot = path.join(appRoot, ".next");
const standaloneApp = path.join(nextRoot, "standalone", "apps", "web");

if (!existsSync(path.join(standaloneApp, "server.js"))) {
  throw new Error("Next.js standalone server was not generated; run the production build first.");
}

mkdirSync(path.join(standaloneApp, ".next"), { recursive: true });
cpSync(path.join(appRoot, "public"), path.join(standaloneApp, "public"), { recursive: true, force: true });
cpSync(path.join(nextRoot, "static"), path.join(standaloneApp, ".next", "static"), { recursive: true, force: true });
