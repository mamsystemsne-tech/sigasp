import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("Font Awesome source is mapped partially to existing Lucide icons without loading its font", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/icon.fontawesome.html"), "utf8");
  const component = await readFile(path.join(root, "components/icons/IconCatalogPage.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  for (const glyph of ["fa-address-book", "fa-bars", "fa-calendar-alt", "fa-check", "fa-envelope", "fa-home", "fa-search", "fa-shopping-cart"]) assert.ok(source.includes(glyph));
  assert.match(component, /const fontAwesomeEquivalents = \[/);
  assert.match(component, /fa-address-book.*Users/s);
  assert.match(component, /17 équivalents sémantiques/);
  assert.match(component, /ne sont pas inclus/);
  assert.doesNotMatch(component, /fontawesome-free|@fortawesome|fa-[a-z]+::before/);

  const route = matrix.routes.find((item) => item.source_route === "/icons");
  assert.ok(route);
  assert.ok(route.additional_source_references.includes("TEMPLATE/gull/html/src/icon.fontawesome.html"));
  assert.equal(route.target_route, "/icons");
});
