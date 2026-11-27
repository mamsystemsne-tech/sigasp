import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("UI kit routes map to protected LIBRARY pages without fabricated business data", async () => {
  const buttonsSource = await readFile(path.join(projectRoot, "TEMPLATE/apps/web/app/uikits/buttons/page.jsx"), "utf8");
  const cardsSource = await readFile(path.join(projectRoot, "TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/ui-kits/cards/cards.component.html"), "utf8");
  const cardsSourceCompact = await readFile(path.join(projectRoot, "TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/ui-kits/cards/cards.component.html"), "utf8");
  const bordersSource = await readFile(path.join(projectRoot, "TEMPLATE/apps/web/app/uikits/borders/page.jsx"), "utf8");
  const widgetSource = await readFile(path.join(projectRoot, "TEMPLATE/apps/web/app/widgets/app/page.jsx"), "utf8");
  const gullWidgetSource = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/widget-app.html"), "utf8");
  const gullWidgetLayoutSource = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/layout1/widget-app.html"), "utf8");

  const buttonsPage = await readFile(path.join(root, "app/(protected)/uikits/buttons/page.js"), "utf8");
  const cardsPage = await readFile(path.join(root, "app/(protected)/uikits/cards/page.js"), "utf8");
  const bordersPage = await readFile(path.join(root, "app/(protected)/uikits/borders/page.js"), "utf8");
  const widgetPage = await readFile(path.join(root, "app/(protected)/widgets/app/page.js"), "utf8");
  const widgetComponent = await readFile(path.join(root, "components/widgets/WidgetAppPage.jsx"), "utf8");

  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(buttonsSource, /Buttons|Primary|Outlined|Text/);
  assert.equal(cardsSource, cardsSourceCompact);
  assert.match(cardsSource, /card-icon-bg-primary/);
  assert.match(cardsSource, /ngb-tab title="Simple"/);
  assert.match(cardsSource, /ngb-tab>\s*<ng-template ngbTabTitle>Fancy title<\/ng-template>/);
  assert.match(cardsSource, /card-profile-1/);
  assert.match(cardsSource, /photo-long-1\.jpg/);
  assert.match(cardsSource, /list-group-flush/);
  assert.match(bordersSource, /Border|Border Color|Border Radius/);
  assert.match(widgetSource, /WidgetAppPage|App/);
  for (const source of [gullWidgetSource, gullWidgetLayoutSource]) {
    assert.match(source, /<h1>App<\/h1>/);
    for (const heading of ["Projects", "Work List", "Mutual Friends", "Recent Comments", "Recent Messages", "Currency Trading", "Browser Status"]) {
      assert.ok(source.includes(heading), `Gull widget app source is missing ${heading}`);
      assert.ok(widgetComponent.includes(heading), `LIBRARY widget app is missing ${heading}`);
    }
  }
  assert.match(widgetComponent, /No project data is connected/);
  assert.match(widgetComponent, /No task source is connected/);
  assert.match(widgetComponent, /<td colSpan=\{4\}/);

  for (const [route, page] of [
    ["/uikits/buttons", buttonsPage],
    ["/uikits/cards", cardsPage],
    ["/uikits/borders", bordersPage],
    ["/widgets/app", widgetPage],
  ]) {
    assert.match(page, /export default function|export const metadata/);
    const entry = matrix.routes.find((item) => item.source_route === route);
    assert.ok(entry, `missing route ${route}`);
    if (route === "/uikits/cards") {
      assert.match(entry.source_reference, /Gull-layout-sidebar-large/);
      assert.match(entry.source_reference, /Gull-layout-sidebar-compact/);
    }
    assert.equal(entry.target_reference, route === "/uikits/buttons" ? "apps/web/app/(protected)/uikits/buttons/page.js" : route === "/uikits/cards" ? "apps/web/app/(protected)/uikits/cards/page.js" : route === "/uikits/borders" ? "apps/web/app/(protected)/uikits/borders/page.js" : "apps/web/app/(protected)/widgets/app/page.js");
    assert.match(entry.status, /migrated/);
  }

  for (const label of ["Boutons", "Cartes", "Bordures", "Widgets"]) {
    assert.match(shell, new RegExp(`label: "${label}`));
  }
});

test("UI kit and widget routes remain behind the protected layout", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});
