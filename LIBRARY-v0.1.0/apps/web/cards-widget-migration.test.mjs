import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");
const sourceLayouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];
const productImages = ["headphone-2.jpg", "headphone-3.jpg", "iphone-2.jpg", "headphone-4.jpg"];

test("widget cards follow both Gull layouts while withholding fictional business and profile data", async () => {
  const sources = await Promise.all(sourceLayouts.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/ui-kits/card-widgets/card-widgets.component.html`),
    "utf8",
  )));
  const logicSources = await Promise.all(sourceLayouts.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/ui-kits/card-widgets/card-widgets.component.ts`),
    "utf8",
  )));
  const component = await readFile(path.join(root, "components/uikit/CardsWidgetPage.jsx"), "utf8");

  assert.equal(sources[0], sources[1]);
  assert.equal(logicSources[0], logicSources[1]);
  for (const source of sources) {
    for (const marker of [
      "Network Stats",
      "Top Selling Products",
      "Top Users",
      "Last Week Sales",
      "Last Month Sales",
      "Last Month Summary",
      "Backups",
      "Downloaded",
    ]) {
      assert.ok(source.includes(marker), `Gull source is missing ${marker}`);
    }
    assert.equal((source.match(/echarts \[options\]/g) ?? []).length, 3);
    for (const image of productImages) assert.ok(source.includes(image));
  }

  for (const layout of sourceLayouts) {
    for (const image of productImages) {
      const sourceImage = await readFile(path.join(
        projectRoot,
        `TEMPLATE/gull/${layout}/src/assets/images/products/${image}`,
      ));
      const migratedImage = await readFile(path.join(root, `public/gull-assets/images/products/${image}`));
      assert.deepEqual(migratedImage, sourceImage, `${image} should match ${layout}`);
    }
  }

  for (const pattern of [
    /Statistiques réseau/,
    /Produits les plus vendus/,
    /Utilisateurs principaux/,
    /Ventes de la semaine dernière/,
    /Ventes du mois dernier/,
    /Résumé du mois dernier/,
    /role="img"/,
    /Aucune donnée connectée/,
    /Aucun catalogue de produits connecté/,
    /Aucune source de données utilisateur connectée/,
    /Aucun résumé mensuel connecté/,
    /Valeur indisponible :/,
    /colSpan=\{2\}/,
    /md:col-span-6/,
    /md:col-span-4/,
  ]) {
    assert.match(component, pattern);
  }
  assert.doesNotMatch(component, /Value unavailable/);
  assert.doesNotMatch(component, /products\.map|userPlaceholders|monthlySummary|Utilisateur exemple|Exemple de produit|Élément [1-4]|Suivre/);
  assert.doesNotMatch(component, /gull-assets\/images\/products|next\/image/);
  assert.doesNotMatch(component, /David Hopkins|James Mitchell|John Doe|Dan Hill|Wireless Headphone|Headphone Black|iPhone 6|Headphone Red|\$450|\$350|\$649|\$150|Total: 32|Total: 302|160GB|30GB|\$1250|\$40250|data: \[/);
});

test("widget cards map to Gull sources and remain protected by server authentication", async () => {
  const route = await readFile(path.join(root, "app/(protected)/uikits/cards-widget/page.js"), "utf8");
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const entry = matrix.routes.find((item) => item.source_route === "/uikits/cards-widget");

  assert.match(route, /CardsWidgetPage/);
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
  assert.ok(entry);
  assert.match(entry.source_reference, /Gull-layout-sidebar-large/);
  assert.match(entry.source_reference, /Gull-layout-sidebar-compact/);
  assert.equal(entry.target_reference, "apps/web/app/(protected)/uikits/cards-widget/page.js");
});
