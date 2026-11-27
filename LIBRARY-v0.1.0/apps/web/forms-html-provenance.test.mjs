import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("Gull HTML image cropper is traceable to the local image cropper route", async () => {
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/image.cropper.html"), "utf8");
  const target = await readFile(path.join(root, "components/forms/ImageCropperPage.jsx"), "utf8");
  const route = matrix.routes.find((entry) => entry.source_route === "/forms/img-cropper");

  assert.match(source, /<h1>Image Cropper<\/h1>/);
  assert.match(source, /cropper\.min\.css/);
  assert.match(target, /image\/*/);
  assert.match(target, /drawCropImage/);
  assert.ok(route?.additional_source_references?.includes("TEMPLATE/gull/html/src/image.cropper.html"));
  assert.equal(route.target_reference, "apps/web/app/(protected)/forms/img-cropper/page.js");
});

test("Gull blank-2 buttons page is traceable to the buttons UI Kit route", async () => {
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/blank-2.html"), "utf8");
  const target = await readFile(path.join(root, "components/uikit/ButtonsPage.jsx"), "utf8");
  const route = matrix.routes.find((entry) => entry.source_route === "/uikits/buttons");

  assert.match(source, /<h1>Buttons<\/h1>/);
  assert.match(source, /Buttons Rounded/);
  assert.match(source, /Button with Icons/);
  assert.match(target, /ButtonsPage/);
  assert.ok(route?.additional_source_references?.includes("TEMPLATE/gull/html/src/blank-2.html"));
});

test("Gull HTML profile and not-found pages are traceable to their LIBRARY routes", async () => {
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const profileSource = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/user.profile.html"), "utf8");
  const profileTarget = await readFile(path.join(root, "components/profile/ProfilePage.jsx"), "utf8");
  const tabsTarget = await readFile(path.join(root, "components/profile/ProfileTabs.jsx"), "utf8");
  const notFoundSource = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/not.found.html"), "utf8");
  const notFoundTarget = await readFile(path.join(root, "app/(public)/others/404/page.js"), "utf8");
  const profileRoute = matrix.routes.find((entry) => entry.source_route === "/pages/profile");
  const notFoundRoute = matrix.routes.find((entry) => entry.source_route === "/others/404");

  assert.match(profileSource, /<h1>User Profile<\/h1>/);
  assert.match(profileSource, /Timeline/);
  assert.match(profileTarget, /ProfileTabs/);
  assert.match(tabsTarget, /timeline/i);
  assert.ok(profileRoute?.additional_source_references?.includes("TEMPLATE/gull/html/src/user.profile.html"));

  assert.match(notFoundSource, /404/);
  assert.match(notFoundTarget, /<p className="text-6xl[^>]*>404<\/p>/);
  assert.ok(notFoundRoute?.additional_source_references?.includes("TEMPLATE/gull/html/src/not.found.html"));
});
