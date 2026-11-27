import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url));

test("Prisma schema defines ADMIN and USER roles", async () => {
  const schema = await readFile(path.join(root, "prisma/schema.prisma"), "utf8");
  assert.match(schema, /enum Role\s*\{[\s\S]*ADMIN[\s\S]*USER[\s\S]*\}/);
});

test("protected dashboard requires a server-side session", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /if \(!user\) redirect\("\/login\?reason=unauthenticated"\)/);
});

test("health route returns a stable service status", async () => {
  const route = await readFile(path.join(root, "app/api/health/route.js"), "utf8");
  assert.match(route, /status:\s*"ok"/);
  assert.match(route, /service:\s*"library-web"/);
});
