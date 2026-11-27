import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("Iconsmind is a dedicated Lucide-adapted catalog with Gull glyph references", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/icons/iconsmind/iconsmind.component.html"), "utf8");
  const sourceLogic = await readFile(path.join(projectRoot, "TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/icons/iconsmind/iconsmind.component.ts"), "utf8");
  const compactSourceLogic = await readFile(path.join(projectRoot, "TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/icons/iconsmind/iconsmind.component.ts"), "utf8");
  const htmlIconReference = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/icons.html"), "utf8");
  const featherHtmlReference = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/icon.feather-icon.html"), "utf8");
  const component = await readFile(path.join(root, "components/icons/IconsMindCatalogPage.jsx"), "utf8");
  const glyphData = await readFile(path.join(root, "lib/iconsmind/glyphs.js"), "utf8");
  const mappingSource = await readFile(path.join(root, "lib/iconsmind/lucide-mappings.js"), "utf8");
  const { iconsmindLucideMappings } = await import("./lib/iconsmind/lucide-mappings.js");
  const routePage = await readFile(path.join(root, "app/(protected)/icons/iconsmind/page.js"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  const parseSourceGlyphs = (text) => JSON.parse(text.match(/icons = (\[[\s\S]*?\])/)[1]);
  const sourceGlyphs = parseSourceGlyphs(sourceLogic);
  const compactGlyphs = parseSourceGlyphs(compactSourceLogic);
  const targetGlyphs = JSON.parse(glyphData.match(/iconsmindGlyphs = (\[[\s\S]*?\]);/)[1]);
  const adaptedGlyphs = ["Add-Window", "Calendar", "Gear", "File-Clipboard-File--Text", "Delete-File", "Mail", "Speach-Bubble-3", "Add-User", "Heart", "Add-Cart", "Credit-Card", "Cloud", "Data-Storage", "Download-from-Cloud", "Camera", "File-Video", "Landscape", "Lock-2", "Security-Check", "Magnifi-Glass1", "Arrow-Forward", "Map-Marker", "Bicycle", "Upload"];

  assert.equal(sourceGlyphs.length, 605);
  assert.deepEqual(compactGlyphs, sourceGlyphs);
  assert.deepEqual(targetGlyphs, sourceGlyphs);
  assert.equal(new Set(targetGlyphs).size, targetGlyphs.length);
  assert.deepEqual(Object.keys(iconsmindLucideMappings).sort(), sourceGlyphs.filter((glyph) => !adaptedGlyphs.includes(glyph)).sort());
  assert.equal(Object.keys(iconsmindLucideMappings).length, 581);
  assert.ok(Object.values(iconsmindLucideMappings).every((Icon) => Icon));
  assert.match(component, /const icons = iconsmindGlyphs\.map\(\(glyph\)/);
  assert.match(component, /additionalIconsByGlyph\.get\(glyph\)/);
  assert.match(component, /Substitution Lucide indicative/);
  assert.doesNotMatch(component, /CircleHelp|Visuel non intégré|marqueur générique/);
  assert.match(mappingSource, /from "lucide-react"/);
  assert.match(component, /Équivalent indicatif/);
  assert.match(component, /adaptedIcons\.length/);

  assert.match(source, /Iconsmind/);
  for (const glyph of ["Add-Window", "Add-Cart", "Data-Storage", "Magnifi-Glass1"]) {
    assert.ok(sourceLogic.includes(`"${glyph}"`), `missing Gull glyph: ${glyph}`);
    assert.ok(targetGlyphs.includes(glyph), `missing target glyph identifier: ${glyph}`);
  }
  for (const glyph of ["Add-Window", "Add-Cart", "Data-Storage", "Magnifi-Glass1", "Gear", "Delete-File", "Add-User"]) {
    assert.ok(component.includes(`glyph: "${glyph}"`), `missing adapted glyph reference: ${glyph}`);
  }
  assert.match(htmlIconReference, /<h1>Icons<\/h1>/);
  assert.match(featherHtmlReference, /data-feather=/);
  assert.match(component, /from "lucide-react"/);
  assert.match(component, /useMemo/);
  assert.match(component, /setQuery/);
  assert.match(component, /aria-label="Noms de glyphes Iconsmind"/);
  assert.match(component, /LIBRARY n’intègre pas la police Iconsmind/);
  assert.doesNotMatch(component + mappingSource, /fontawesome|data-feather|iconsmind\.woff|TEMPLATE\//i);
  assert.match(routePage, /IconsMindCatalogPage/);
  assert.match(shell, /label: "Catalogue Iconsmind", href: "\/icons\/iconsmind"/);

  const route = matrix.routes.find((item) => item.source_route === "/icons/iconsmind");
  assert.ok(route);
  assert.equal(route.target_route, "/icons/iconsmind");
  assert.equal(route.target_reference, "apps/web/app/(protected)/icons/iconsmind/page.js");
  assert.match(route.source_reference, /Gull-layout-sidebar-large.*iconsmind\.component\.html/);
  assert.match(route.source_reference, /TEMPLATE\/gull\/html\/src\/icons\.html/);
  assert.match(route.status, /distinct-catalog/);
});

test("Iconsmind catalog is protected by the shared server layout", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});
