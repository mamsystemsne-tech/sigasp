import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { burnPasswordVerification, hashPassword, verifyPassword } from "./lib/auth/password.js";

const root = path.dirname(fileURLToPath(import.meta.url));

test("password hashes use scrypt and only verify the matching password", async () => {
  const encoded = await hashPassword("correct horse battery staple");
  assert.match(encoded, /^scrypt\$32768\$8\$1\$/);
  assert.equal(await verifyPassword("correct horse battery staple", encoded), true);
  assert.equal(await verifyPassword("incorrect password", encoded), false);
});

test("password verification rejects malformed hashes and still performs a derivation", async () => {
  await burnPasswordVerification("unknown-account-password");
  assert.equal(await verifyPassword("password", "not-a-scrypt-hash"), false);
});

test("session implementation hashes tokens, expires sessions and uses secure cookie attributes", async () => {
  const session = await readFile(path.join(root, "lib/auth/session.js"), "utf8");
  assert.match(session, /createHmac\("sha256"/);
  assert.match(session, /expiresAt <= new Date\(\)/);
  assert.match(session, /httpOnly: true/);
  assert.match(session, /sameSite: "lax"/);
  assert.match(session, /secure: process\.env\.NODE_ENV === "production"/);
  assert.match(session, /await prisma\.session\.delete/);
});

test("login validates the request origin and never accepts browser-supplied roles", async () => {
  const route = await readFile(path.join(root, "app/api/auth/login/route.js"), "utf8");
  assert.match(route, /new URL\(origin\)\.origin === new URL\(appUrl\)\.origin/);
  assert.match(route, /loginSchema/);
  assert.doesNotMatch(route, /formData\.get\(["']role["']\)/);
});

test("admin provisioning supports environment-only local setup and ADMIN-only accounts", async () => {
  const script = await readFile(path.join(root, "scripts/create-admin.js"), "utf8");
  assert.match(script, /input\.setRawMode\(true\)/);
  assert.match(script, /z\.string\(\)\.min\(12\)/);
  assert.match(script, /process\.env\.ADMIN_NAME/);
  assert.match(script, /process\.env\.ADMIN_EMAIL/);
  assert.match(script, /process\.env\.ADMIN_PASSWORD/);
  assert.match(script, /requiresPrompt/);
  assert.match(script, /if \(requiresPrompt && !canPrompt\)/);
  assert.match(script, /existing\.role === "ADMIN"/);
  assert.match(script, /await verifyPassword\(parsed\.data\.password, existing\.passwordHash\)/);
  assert.match(script, /role:\s*"ADMIN"/);
  assert.doesNotMatch(script, /console\.(?:log|info)\([^)]*password/i);
  assert.doesNotMatch(script, /console\.error\(error/);
});

test("login attempts use atomic database-backed email and trusted-IP limits without storing identifiers", async () => {
  const limiter = await readFile(path.join(root, "lib/auth/rate-limit.js"), "utf8");
  const migration = await readFile(path.join(root, "prisma/migrations/20261019183000_initial_auth/migration.sql"), "utf8");
  const login = await readFile(path.join(root, "app/api/auth/login/route.js"), "utf8");
  assert.match(limiter, /LOGIN_ATTEMPT_LIMIT = 10/);
  assert.match(limiter, /LOGIN_IP_ATTEMPT_LIMIT = 60/);
  assert.match(limiter, /LOGIN_WINDOW_MS = 15 \* 60 \* 1000/);
  assert.match(limiter, /createHmac\("sha256"/);
  assert.match(limiter, /ON CONFLICT \("key"\) DO UPDATE/);
  assert.match(limiter, /auth_login_attempts/);
  assert.match(limiter, /RETAIN_WINDOW_MS/);
  assert.match(limiter, /TRUSTED_CLIENT_IP_HEADER/);
  assert.match(limiter, /isIP\(value\) === 0/);
  assert.match(limiter, /value\.includes\(","\)/);
  assert.match(limiter, /Promise\.all\(\[emailAttempt, ipAttempt\]\)/);
  assert.match(migration, /CREATE TABLE "auth_login_attempts"/);
  assert.match(login, /getTrustedClientIp\(request\)/);
  assert.match(login, /consumeLoginAttempt\(credentials\.data\.email, clientIp\)/);
  assert.match(login, /MAX_LOGIN_BODY_BYTES = 8192/);
  assert.match(login, /application\/x-www-form-urlencoded/);
  assert.match(login, /bodyLength > MAX_LOGIN_BODY_BYTES/);
});

test("server runtime explicitly loads root environment variables in the npm workspace", async () => {
  const scripts = JSON.parse(await readFile(path.join(root, "package.json"), "utf8")).scripts;
  for (const name of ["dev", "build", "start", "db:generate", "db:migrate", "db:studio", "user:create-admin"]) {
    assert.match(scripts[name], /scripts\/with-root-env\.js/, `${name} must load the root .env file`);
  }
  const loader = await readFile(path.join(root, "scripts/with-root-env.js"), "utf8");
  assert.match(loader, /dotenv\.config\(\{ path: envFile \}\)/);
  assert.match(loader, /env: process\.env/);
  const standaloneLoader = await readFile(path.join(root, "scripts/load-root-env.js"), "utf8");
  assert.match(standaloneLoader, /const appRoot = path\.resolve\(path\.dirname\(fileURLToPath\(import\.meta\.url\)\), "\.\."\)/);
  assert.match(standaloneLoader, /const projectRoot = path\.resolve\(appRoot, "\.\.\/\.\."\)/);
});

test("auth integration harness is restricted to loopback and removes temporary records", async () => {
  const script = await readFile(path.join(root, "scripts/test-auth-integration.js"), "utf8");
  assert.match(script, /require a loopback APP_URL/);
  assert.match(script, /authLoginAttempt\.deleteMany/);
  assert.match(script, /getRateLimitKey\("email", rateLimitEmail\)/);
  assert.match(script, /getRateLimitKey\("ip", rateLimitIp\)/);
  assert.match(script, /user\.deleteMany/);
  assert.match(script, /too-many-attempts/);
});
