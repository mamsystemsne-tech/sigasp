import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const projectRoot = path.resolve(appRoot, "../..");
const loaded = dotenv.config({ path: path.join(projectRoot, ".env") });
if (loaded.error && loaded.error.code !== "ENOENT") throw loaded.error;
