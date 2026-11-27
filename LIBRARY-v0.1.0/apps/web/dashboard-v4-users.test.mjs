import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { isAdminUser } from "./lib/auth/authorization.js";

test("only an active server session with ADMIN role can read the account directory", () => {
  assert.equal(isAdminUser({ id: "admin", role: "ADMIN", isActive: true }), true);
  assert.equal(isAdminUser({ id: "user", role: "USER", isActive: true }), false);
  assert.equal(isAdminUser({ id: "disabled-admin", role: "ADMIN", isActive: false }), false);
  assert.equal(isAdminUser({ id: "untrusted", role: "ADMIN" }), false);
  assert.equal(isAdminUser(null), false);
});

test("Dashboard V2 and V4 user directories are admin-gated and select only public fields", async () => {
  const service = await readFile(new URL("./lib/users/admin-users.js", import.meta.url), "utf8");
  const authorization = await readFile(new URL("./lib/auth/authorization.js", import.meta.url), "utf8");
  const pages = await Promise.all([2, 4].map((version) => readFile(new URL(`./app/(protected)/dashboard/v${version}/page.js`, import.meta.url), "utf8")));
  const table = await readFile(new URL("./components/dashboard/AdminRecentUsersTable.jsx", import.meta.url), "utf8");

  assert.match(service, /getRequestSessionUser/);
  assert.match(service, /if \(!isAdminUser\(user\)\) return/);
  assert.match(authorization, /user\?\.role === "ADMIN" && user\.isActive === true/);
  assert.match(service, /select: \{ id: true, name: true, email: true, role: true, isActive: true, createdAt: true \}/);
  assert.doesNotMatch(service, /passwordHash/);
  for (const page of pages) {
    assert.match(page, /getAdminRecentUsers/);
    assert.match(page, /<AdminRecentUsersTable directory=\{userDirectory\}/);
  }
  assert.match(table, /Liste réservée aux administrateurs/);
  assert.match(table, /Comptes utilisateurs récemment créés/);

  const matrix = JSON.parse(await readFile(new URL("../../docs/migration/route-matrix.json", import.meta.url), "utf8"));
  const v4Route = matrix.routes.find((item) => item.target_route === "/dashboard/v4");
  assert.match(v4Route.validation, /MIG-195-admin-only-recent-user-directory/);
  const v2Route = matrix.routes.find((item) => item.target_route === "/dashboard/v2");
  assert.match(v2Route.validation, /MIG-196-admin-only-recent-user-directory/);

  for (const sourcePath of [
    "../../TEMPLATE/gull/html/src/dashboard.v2.html",
    "../../TEMPLATE/gull/html/src/layout1/dashboard2.html",
    "../../TEMPLATE/gull/html/src/layout2/dashboard2.html",
    "../../TEMPLATE/gull/html/src/layout4/dashboard2.html",
  ]) {
    const source = await readFile(new URL(sourcePath, import.meta.url), "utf8");
    assert.match(source, /New Users/);
    assert.match(source, /user_table/);
  }
});
