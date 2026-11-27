import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

const references = [
  { route: "accordions", source: "accordion.html", heading: /<h1>Accordion<\/h1>/, target: "components/ui-kit/AccordionsPage.jsx", marker: /role="tablist"/ },
  { route: "accordions", source: "collapsible.html", heading: /Accordion With Controls/, target: "components/ui-kit/AccordionsPage.jsx", marker: /Collapsibles Gull/ },
  { route: "badges", source: "badges.html", heading: /<h1>Badges<\/h1>/, target: "components/uikit/BadgesPage.jsx", marker: /id: "primary"/ },
  { route: "borders", source: "b4.borders.html", heading: /<h1>Bootstrap Utilities<\/h1>/, target: "app/(protected)/uikits/borders/page.js", marker: /BordersPage/ },
  { route: "loaders", source: "loaders.html", heading: /<h1>Loaders<\/h1>/, target: "app/(protected)/uikits/loaders/page.js", marker: /LoadersPage/ },
  { route: "popover", source: "popover.html", heading: /<h1>Popover<\/h1>/, target: "components/uikit/PopoverPage.jsx", marker: /aria-expanded/ },
  { route: "colors", source: "colors-example.html", heading: /<h1>Colors<\/h1>/, target: "components/uikit/BootstrapReferencePage.jsx", marker: /colorScales/ },
];

test("HTML Gull references are traceable to the existing protected UI Kit routes", async () => {
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  for (const reference of references) {
    const html = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src", reference.source), "utf8");
    const target = await readFile(path.join(root, reference.target), "utf8");
    const route = matrix.routes.find((entry) => entry.source_route === `/uikits/${reference.route}`);

    assert.match(html, reference.heading, `${reference.source} must be the expected Gull page`);
    assert.match(target, reference.marker, `${reference.route} target must retain its expected implementation`);
    assert.ok(route, `missing route /uikits/${reference.route}`);
    assert.ok(route.source_reference.includes(`TEMPLATE/gull/html/src/${reference.source}`)
      || route.additional_source_references?.includes(`TEMPLATE/gull/html/src/${reference.source}`));
    assert.equal(route.target_reference, `apps/web/app/(protected)/uikits/${reference.route}/page.js`);

    if (reference.source === "colors-example.html") {
      assert.equal((html.match(/class="[^"]*\b(?:purple|yellow|indigo|red|pink|orange|green|teal|cyan|gray)-(?:100|200|300|400|500|600|700|800|900)\b[^"]*"/g) ?? []).length, 90);
      assert.equal((target.match(/\["[^"]+", \["#/g) ?? []).length, 10);
      assert.match(target, /\[100, 200, 300, 400, 500, 600, 700, 800, 900\]/);
    }
  }
});

test("uniquely mapped layout3 screens retain horizontal-shell source provenance", async () => {
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const htmlFiles = await readdir(path.join(projectRoot, "TEMPLATE/gull/html/src/layout3"));
  const sourceRefs = matrix.routes.flatMap((route) => {
    const refs = [route.source_reference || "", ...(route.additional_source_references || [])];
    return refs.flatMap((reference) => {
      const match = reference.match(/TEMPLATE\/gull\/html\/src\/layout3\/([^ ;]+\.html)/);
      return match ? [{ route, source: match[1] }] : [];
    });
  });

  assert.equal(sourceRefs.length, 82);
  for (const { route, source } of sourceRefs) {
    assert.ok(htmlFiles.includes(source), `missing horizontal source ${source}`);
    const html = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/layout3", source), "utf8");
    assert.match(html, /layout-horizontal-bar/);
    assert.equal(matrix.routes.filter((entry) => [entry.source_reference, ...(entry.additional_source_references || [])].some((reference) => reference?.includes(`TEMPLATE/gull/html/src/layout3/${source}`))).length, 1);
    assert.ok(route.target_route, `missing target for ${source}`);
  }
});
