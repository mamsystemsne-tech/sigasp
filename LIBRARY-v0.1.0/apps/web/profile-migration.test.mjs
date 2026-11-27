import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("profile route matches all Gull tabs without copying fictional profile content", async () => {
  const route = await readFile(path.join(root, "app/(protected)/pages/profile/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/profile/ProfilePage.jsx"), "utf8");
  const tabsComponent = await readFile(path.join(root, "components/profile/ProfileTabs.jsx"), "utf8");
  const largeTemplate = await readFile(path.join(projectRoot, "TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/pages/user-profile/user-profile.component.html"), "utf8");
  const compactTemplate = await readFile(path.join(projectRoot, "TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/pages/user-profile/user-profile.component.html"), "utf8");
  const largeComponent = await readFile(path.join(projectRoot, "TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/pages/user-profile/user-profile.component.ts"), "utf8");
  const compactComponent = await readFile(path.join(projectRoot, "TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/pages/user-profile/user-profile.component.ts"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.equal(largeTemplate, compactTemplate, "Gull profile templates should match across editions");
  assert.equal(largeComponent, compactComponent, "Gull profile components should match across editions");
  const tabs = [
    ["Timeline", "Activité"],
    ["About", "À propos"],
    ["Friends", "Relations"],
    ["Photos", "Photos"],
  ];
  for (const [sourceLabel, targetLabel] of tabs) {
    assert.ok(largeTemplate.includes(`<ngb-tab title="${sourceLabel}">`), `missing Gull profile tab: ${sourceLabel}`);
    assert.ok(tabsComponent.includes(`label: "${targetLabel}"`), `missing localized profile tab: ${targetLabel}`);
  }

  assert.match(route, /getRequestSessionUser/);
  assert.match(route, /ProfilePage/);
  assert.match(component, /Session serveur vérifiée/);
  assert.match(component, /Informations du compte/);
  assert.match(component, /Aucune donnée de profil externe branchée/);
  assert.match(component, /<ProfileTabs user=\{user\}/);
  assert.match(tabsComponent, /role="tablist"/);
  assert.match(tabsComponent, /role="tab"/);
  assert.match(tabsComponent, /aria-selected=\{selected\}/);
  assert.match(tabsComponent, /role="tabpanel"/);
  assert.match(tabsComponent, /event\.key === "ArrowRight"/);
  assert.match(tabsComponent, /event\.key === "ArrowLeft"/);
  assert.match(tabsComponent, /event\.key === "Home"/);
  assert.match(tabsComponent, /event\.key === "End"/);
  assert.match(tabsComponent, /user\?\.name/);
  assert.match(tabsComponent, /user\?\.email/);
  assert.match(tabsComponent, /user\?\.role/);
  assert.match(tabsComponent, /Aucune activité n’est disponible/);
  assert.match(tabsComponent, /Aucune donnée de relation ou de contact n’est connectée/);
  assert.match(tabsComponent, /Aucune collection de photos de profil n’est connectée/);
  assert.doesNotMatch(tabsComponent, /Timothy Carlson|Jassica Hike|Henry krick|David Hopkins|James Mitchell|John Doe|Dan Hill|photo-wide-[12]\.jpg/);
  assert.match(shell, /href: "\/pages\/profile"/);
  assert.match(shell, /migrated: true/);

  const entry = matrix.routes.find((item) => item.source_route === "/pages/profile");
  assert.ok(entry);
  assert.equal(entry.status, "migrated-gull-profile-tabs-session-safe");
  assert.match(entry.source_reference, /Gull-layout-sidebar-large/);
  assert.match(entry.source_reference, /Gull-layout-sidebar-compact/);
  assert.equal(entry.target_reference, "apps/web/app/(protected)/pages/profile/page.js");
});

test("profile tabs use manual activation and retain focus after keyboard navigation", async () => {
  const tabsComponent = await readFile(path.join(root, "components/profile/ProfileTabs.jsx"), "utf8");

  assert.match(tabsComponent, /tabIndex=\{selected \? 0 : -1\}/);
  assert.match(tabsComponent, /tabRefs\.current\[index\]\?\.focus\(\)/);
  assert.match(tabsComponent, /aria-controls=\{`profile-panel-\$\{id\}`\}/);
  assert.match(tabsComponent, /aria-labelledby=\{`profile-tab-\$\{activeTab\}`\}/);
  assert.match(tabsComponent, /setActiveTab\(id\)/);
});

test("profile route stays behind the protected server layout", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});
