import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(root, "../..");

test("Gull carousel variants map to a protected, accessible screen", async () => {
  const matrix = JSON.parse(await readFile(path.join(project, "docs/migration/route-matrix.json"), "utf8"));
  const source = await readFile(path.join(project, "TEMPLATE/gull/html/src/carousel.html"), "utf8");
  const component = await readFile(path.join(root, "components/uikit/CarouselShowcase.jsx"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/uikits/carousel/page.js"), "utf8");
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  const row = matrix.routes.find((item) => item.source_route === "/uikits/carousel");
  assert.match(source, /Carousel With Keyboard Option/);
  assert.match(source, /Carousel With Pause Option/);
  assert.match(component, /aria-roledescription="carrousel"/);
  assert.match(component, /ArrowLeft/);
  assert.match(component, /onMouseEnter/);
  assert.match(component, /prefers-reduced-motion: reduce/);
  assert.match(component, /reducedMotion \|\| focusPaused/);
  assert.match(component, /onFocusCapture=\{config\.interval/);
  assert.match(component, /onBlurCapture=\{config\.interval/);
  assert.match(component, /aria-label="Diapositive suivante"/);
  assert.match(component, /role="status" aria-live="polite" aria-atomic="true"/);
  assert.match(component, /setAnnouncement\(`Diapositive \$\{nextSlide \+ 1\} sur \$\{slides\.length\}/);
  assert.match(component, /onClick=\{\(\) => selectSlide\(i\)\}/);
  const timerCallback = component.match(/const timer = window\.setInterval\(\(\) => \{([\s\S]*?)\}, config\.interval\);/)?.[1];
  assert.ok(timerCallback);
  assert.doesNotMatch(timerCallback, /setAnnouncement/);
  assert.match(layout, /getRequestSessionUser/);
  assert.match(page, /CarouselShowcase/);
  assert.doesNotMatch(component, /TEMPLATE\//);
  assert.equal(row.target_reference, "apps/web/app/(protected)/uikits/carousel/page.js");
  assert.equal(row.status, "ui-structure-migrated-validation-pending");
});
