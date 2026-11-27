import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");
const sourceLayouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];

test("e-commerce cards follow both Gull layouts and only use migrated source images", async () => {
  const sourcePages = await Promise.all(sourceLayouts.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/ui-kits/cards-ecommerce/cards-ecommerce.component.html`),
    "utf8",
  )));
  const component = await readFile(path.join(root, "components/uikit/CardsEcommercePage.jsx"), "utf8");
  const route = await readFile(path.join(root, "app/(protected)/uikits/cards-ecommerce/page.js"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.equal(sourcePages[0], sourcePages[1]);
  for (const source of sourcePages) {
    assert.match(source, /card-ecommerce-1/);
    assert.match(source, /card-ecommerce-2/);
    assert.match(source, /card-ecommerce-3/);
    assert.match(source, /photo-long-3\.jpg/);
    assert.match(source, /photo-wide-1\.jpg/);
  }

  for (const asset of ["photo-long-3.jpg", "photo-wide-1.jpg"]) {
    const migratedAsset = await readFile(path.join(root, `public/gull-assets/images/${asset}`));
    for (const layout of sourceLayouts) {
      const sourceAsset = await readFile(path.join(
        projectRoot,
        `TEMPLATE/gull/${layout}/src/assets/images/${asset}`,
      ));
      assert.deepEqual(migratedAsset, sourceAsset, `${asset} should match ${layout}`);
    }
    assert.ok(component.includes(`/gull-assets/images/${asset}`));
  }

  assert.match(component, /Cloud size=\{76\}/);
  assert.match(component, /lg:col-span-3/);
  assert.match(component, /lg:col-span-6/);
  assert.match(component, /disabled/);
  assert.match(component, /Achat indisponible/);
  assert.doesNotMatch(component, /Acheter indisponible/);
  assert.match(component, /Aucun prix configuré/);
  assert.match(component, /Aucune description de produit n’est associée/);
  assert.match(component, /Cartes e-commerce/);
  assert.doesNotMatch(component, /Cloud product card|Buy now|No price configured|Seller not configured|Featured product card|Purchase unavailable/);
  assert.match(route, /title: "Cartes e-commerce \| LIBRARY"/);
  assert.doesNotMatch(component, /Cloud product one|Produt featured|ABC Cafe|\$\d/);
  assert.match(route, /CardsEcommercePage/);

  const entry = matrix.routes.find((item) => item.source_route === "/uikits/cards-ecommerce");
  assert.ok(entry);
  assert.match(entry.source_reference, /Gull-layout-sidebar-large/);
  assert.match(entry.source_reference, /Gull-layout-sidebar-compact/);
  assert.equal(entry.target_reference, "apps/web/app/(protected)/uikits/cards-ecommerce/page.js");
});

test("e-commerce examples remain protected from anonymous requests", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});
