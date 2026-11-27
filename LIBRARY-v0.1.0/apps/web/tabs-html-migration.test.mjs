import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(root, "../..");

test("Gull tabs screens remain distinct and map their reference HTML", async () => {
  const matrix = JSON.parse(await readFile(path.join(project, "docs/migration/route-matrix.json"), "utf8"));
  const shared = await readFile(path.join(root, "components/uikit/TabsShowcase.jsx"), "utf8");
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(shared, /role="tablist"/);
  assert.match(shared, /ArrowRight/);
  assert.match(shared, /ArrowLeft/);
  assert.match(shared, /aria-selected/);
  assert.match(shared, /disabledTabs: \["Désactivé"\]/);
  assert.match(shared, /aria-disabled=\{disabled \|\| undefined\}/);
  assert.match(shared, /if \(!disabled\) \{ setSelectedTab\(tabIndex\); setSelectedMenuAction\(null\); \}/);
  assert.match(shared, /const enabled = group\.tabs\.map/);
  assert.match(shared, /ArrowRight.*enabled\.length/s);
  assert.match(shared, /menuTabs: \["Favoris", "Archives"\]/);
  assert.match(shared, /menuTabs: \["Action", "Autre action", "Autre option", "Lien séparé"\]/);
  assert.equal((shared.match(/iconTabs: true/g) ?? []).length, 2);
  assert.match(shared, /import \{[^}]*Home[^}]*\} from "lucide-react"/);
  assert.match(shared, /group\.iconTabs \? Home : null/);
  assert.match(shared, /title: "Onglets ajustés".*fill: true/s);
  assert.match(shared, /title: "Pilules".*pill: true/s);
  assert.match(shared, /title: "Pilules avec icônes".*icons: \[Settings, MapPin, Info\]/s);
  assert.match(shared, /title: "Onglets ajustés".*menuIcon: Download/s);
  assert.match(shared, /title: "Pilules avec icônes".*menuIcon: Gift/s);
  assert.match(shared, /group\.menuIcon && <group\.menuIcon aria-hidden="true"/);
  assert.match(shared, /title: "Pilules ajustées".*pill: true, fill: true/s);
  assert.match(shared, /group\.fill \? "flex-1"/);
  assert.match(shared, /group\.pill \? "rounded-full"/);
  assert.match(shared, /aria-haspopup="menu"/);
  assert.match(shared, /initialItem\?\.focus\(\)/);
  assert.match(shared, /event\.key !== "ArrowDown" && event\.key !== "ArrowUp"/);
  assert.match(shared, /event\.key === "Home"\) next = 0/);
  assert.match(shared, /event\.key === "End"\) next = items\.length - 1/);
  assert.match(shared, /onBlur=\{\(event\) => \{ if \(!event\.currentTarget\.contains\(event\.relatedTarget\)\) setMenuOpen\(false\); \}\}/);
  assert.match(shared, /role="menuitem"/);
  assert.match(shared, /setSelectedMenuAction\(label\); setMenuOpen\(false\)/);
  assert.match(shared, /aria-selected=\{selectedTab === tabIndex\}/);
  assert.match(shared, /role="tabpanel" id=\{`\$\{id\}-panel`\} aria-labelledby=\{`\$\{id\}-tab-\$\{selectedTab\}`\}/);
  assert.match(shared, /role="status" className=.*Action du menu sélectionnée/);
  for (const [route, source, target, variant] of [
    ["/uikits/tabs", "tabs.html", "uikits/tabs/page.js", "gull"],
    ["/uikits/bootstrap-tabs", "bootstrap-tab.html", "uikits/bootstrap-tabs/page.js", "bootstrap"],
  ]) {
    const row = matrix.routes.find((item) => item.source_route === route);
    const original = await readFile(path.join(project, "TEMPLATE/gull/html/src", source), "utf8");
    const page = await readFile(path.join(root, "app/(protected)", target), "utf8");
    assert.ok(original.includes("role=\"tab\""));
    assert.match(page, new RegExp(`variant="${variant}"`));
    assert.equal(row.source_reference, `TEMPLATE/gull/html/src/${source}`);
    assert.equal(row.target_reference, `apps/web/app/(protected)/${target}`);
    assert.equal(row.status, "ui-structure-migrated-validation-pending");
  }
  const bootstrapSource = await readFile(path.join(project, "TEMPLATE/gull/html/src/bootstrap-tab.html"), "utf8");
  const gullSource = await readFile(path.join(project, "TEMPLATE/gull/html/src/tabs.html"), "utf8");
  assert.match(bootstrapSource, /aria-disabled="true"/);
  assert.match(bootstrapSource, /Adjusted Tabs/);
  assert.match(bootstrapSource, /Separated link/);
  assert.match(bootstrapSource, /Something else here/);
  assert.match(bootstrapSource, /Pill Icon Tabs/);
  assert.match(bootstrapSource, /Adjusted Pills/);
  assert.match(bootstrapSource, /nav-pills nav-fill/);
  assert.match(bootstrapSource, /i-Download ul-tab__icon/);
  assert.match(bootstrapSource, /i-Gift-Box ul-tab__icon/);
  assert.match(gullSource, /Tab With Dropdown/);
  assert.match(gullSource, /@fat/);
  assert.match(gullSource, /@mdo/);
  assert.match(gullSource, /Basic Tab With Icon/);
  assert.match(gullSource, /i-Home1/);
});
