import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");
const sourceRoot = path.join(projectRoot, "TEMPLATE/gull/html/src/sessions");

test("Gull session references map to LIBRARY sign-in, recovery, registration and not-found screens", async () => {
  const routes = [
    ["signin.html", "app/(public)/login/page.js"],
    ["forgot.html", "app/(public)/forgot-password/page.js"],
    ["signup.html", "app/(public)/register/page.js"],
    ["not-found.html", "app/(public)/others/404/page.js"],
  ];
  for (const [source, target] of routes) {
    await access(path.join(sourceRoot, source));
    await access(path.join(root, target));
  }

  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  assert.equal(matrix.routes.find((route) => route.source_route === "/sessions/signin").target_route, "/login");
  assert.equal(matrix.routes.find((route) => route.source_route === "/sessions/forgot").target_route, "/forgot-password");
  assert.equal(matrix.routes.find((route) => route.source_route === "/sessions/signup").target_route, "/register");
  assert.equal(matrix.routes.find((route) => route.source_route === "/others/404").target_route, "/others/404");
});

test("sign-in uses Gull imagery and keeps the protected server login action", async () => {
  const login = await readFile(path.join(root, "app/(public)/login/page.js"), "utf8");
  const frame = await readFile(path.join(root, "components/auth/SessionFrame.jsx"), "utf8");
  const source = await readFile(path.join(sourceRoot, "signin.html"), "utf8");
  assert.match(login, /action="\/api\/auth\/login"/);
  assert.match(login, /autoComplete="username"/);
  assert.match(login, /autoComplete="current-password"/);
  assert.match(login, /Mot de passe oublié/);
  assert.match(frame, /photo-wide-4\.jpg/);
  assert.match(frame, /photo-long-3\.jpg/);
  assert.match(source, /photo-wide-4\.jpg/);
  assert.match(source, /photo-long-3\.jpg/);
  await access(path.join(root, "public/gull-assets/images/photo-wide-4.jpg"));
  await access(path.join(root, "public/gull-assets/images/photo-long-3.jpg"));
});

test("unsupported registration and password reset flows are explicitly non-functional", async () => {
  const register = await readFile(path.join(root, "app/(public)/register/page.js"), "utf8");
  const recovery = await readFile(path.join(root, "app/(public)/forgot-password/page.js"), "utf8");
  assert.match(register, /inscription publique n’est pas disponible/);
  assert.doesNotMatch(register, /<form|action="\/api/);
  assert.match(recovery, /réinitialisation automatique n’est pas activée/);
  assert.doesNotMatch(recovery, /<form|action="\/api/);
});

test("historical session URLs redirect to their consolidated LIBRARY routes", async () => {
  const redirects = [
    ["sessions/signin/page.js", /redirect\("\/login"\)/],
    ["sessions/forgot/page.js", /redirect\("\/forgot-password"\)/],
    ["sessions/signup/page.js", /redirect\("\/register"\)/],
    ["sessions/not-found/page.js", /redirect\("\/others\/404"\)/],
  ];
  for (const [route, expected] of redirects) {
    assert.match(await readFile(path.join(root, "app/(public)", route), "utf8"), expected);
  }
});
