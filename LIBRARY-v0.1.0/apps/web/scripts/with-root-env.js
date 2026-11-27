import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(appRoot, "../..");
const envFile = path.join(repoRoot, ".env");
const loaded = dotenv.config({ path: envFile });
if (loaded.error && loaded.error.code !== "ENOENT") {
  throw loaded.error;
}

const [entryPoint, ...args] = process.argv.slice(2);
if (!entryPoint) throw new Error("A command entry point is required.");

const child = spawnSync(process.execPath, [entryPoint, ...args], {
  cwd: appRoot,
  env: process.env,
  stdio: "inherit",
});

if (child.error) throw child.error;
process.exitCode = child.status ?? 1;
