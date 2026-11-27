import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, "../..");

test("AppShell migrates the Gull global layout and traps/restores search focus", async () => {
  const shell = await readFile(path.join(here, "components/layout/AppShell.jsx"), "utf8");
  for (const token of ["primary-sidebar", "global-search-title", "Notifications", "Ouvrir le menu", "Fermer le menu", "requestFullscreen", "aria-expanded", "aria-current", "aria-haspopup=\"dialog\"", "Ctrl+K", "searchDialogRef", "searchOpenerRef", "trapTabFocus"]) {
    assert.ok(shell.includes(token), `Missing layout feature: ${token}`);
  }
  assert.match(shell, /setSearchOpen\(true\)/);
  assert.match(shell, /event\.key === "Escape"/);
  assert.match(shell, /searchOpenerRef\.current\.focus\(\)/);
  assert.match(shell, /searchOpenerRef\.current = document\.getElementById\("main-content"\)/);
  assert.match(shell, /role="dialog" aria-modal="true"/);
  assert.match(shell, /Aucune notification disponible/);
  assert.match(shell, /user\.email/);
  assert.match(shell, /\/api\/auth\/logout/);
  assert.match(shell, /data-sidebar-scroll-area className="min-h-0 flex-1 overflow-y-auto overscroll-contain"/);
});

test("Gull HTML reference contains the source global header, sidebar, notifications and search overlay", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/dashboard.v1.html"), "utf8");
  for (const token of ["app-admin-wrap layout-sidebar-large", "main-header", "menu-toggle", "search-bar", "dropdownNotification", "sidebar-left", "sidebar-overlay", "search-ui"]) {
    assert.ok(source.includes(token), `Missing source reference: ${token}`);
  }
});

test("compact Gull sidebar exposes its primary rail and mapped secondary route navigation", async () => {
  const shell = await readFile(path.join(here, "components/layout/AppShell.jsx"), "utf8");
  const root = path.join(projectRoot, "TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/shared/components/layouts/admin-layout-sidebar-compact");
  const [layout, sidebar, sidebarController, navigationService] = await Promise.all([
    readFile(path.join(root, "admin-layout-sidebar-compact.component.html"), "utf8"),
    readFile(path.join(root, "sidebar-compact/sidebar-compact.component.html"), "utf8"),
    readFile(path.join(root, "sidebar-compact/sidebar-compact.component.ts"), "utf8"),
    readFile(path.join(projectRoot, "TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/shared/services/navigation.service.ts"), "utf8"),
  ]);

  assert.match(layout, /layout-sidebar-compact/);
  assert.match(sidebar, /navigation-left/);
  assert.match(sidebar, /sidebar-left-secondary/);
  assert.match(sidebarController, /selectItem\(item\)/);
  assert.match(navigationService, /name: 'Dashboard'/);
  assert.match(navigationService, /name: 'UI kits'/);
  assert.match(navigationService, /name: 'Data Tables'/);
  assert.match(shell, /Navigation principale/);
  assert.match(shell, /Pages : \$\{activeSection\.label\}/);
  assert.match(shell, /Activer la navigation compacte/);
  assert.match(shell, /Activer la navigation classique/);
  assert.match(shell, /aria-pressed=\{sidebarMode === "compact"\}/);
  for (const section of ['"dashboard"', '"uikits"', '"apps"', '"forms"', '"tables"', '"pages"', '"icons"']) {
    assert.ok(shell.includes(`id: ${section}`), `Missing compact navigation group ${section}`);
  }
});

test("horizontal Gull shell maps grouped, keyboard-accessible route navigation", async () => {
  const shell = await readFile(path.join(here, "components/layout/AppShell.jsx"), "utf8");
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/blank.horizontal-bar.html"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const blankRoute = matrix.routes.find((route) => route.target_route === "/uikits/blank");

  assert.match(source, /layout-horizontal-bar/);
  assert.match(source, /horizontal-bar-wrap/);
  assert.match(shell, /function HorizontalNavigation\(/);
  assert.match(shell, /aria-label="Navigation horizontale"/);
  assert.match(shell, /Activer la navigation horizontale/);
  assert.match(shell, /horizontal-nav-\$\{id\}/);
  assert.match(shell, /max-h-\[min\(70vh,32rem\)\]/);
  assert.match(blankRoute.source_reference, /TEMPLATE\/gull\/html\/src\/blank\.horizontal-bar\.html/);
});

test("large navigation groups routes by Gull module instead of broad workspace buckets", async () => {
  const shell = await readFile(path.join(here, "components/layout/AppShell.jsx"), "utf8");
  assert.match(shell, /compactSections\.map\(\(\{ id, label \}\) => \(\s*<NavSection key=\{id\} title=\{label\} items=\{navigation\.filter\(\(item\) => getCompactSectionForItem\(item\) === id\)\}/);
  assert.doesNotMatch(shell, /<NavSection title="(Espace de travail|Gestion)"/);

  for (const [sectionId, routePrefix] of [
    ["dashboard", "/dashboard"],
    ["uikits", "/uikits"],
    ["forms", "/forms"],
    ["tables", "/tables"],
    ["pages", "/pages"],
    ["icons", "/icons"],
  ]) {
    assert.match(shell, new RegExp(`pathname\\.startsWith\\("${routePrefix}"\\).*return "${sectionId}"`));
  }
});

test("layout report records implemented and pending behavior separately", async () => {
  const report = await readFile(path.join(projectRoot, "docs/migration/TASK-MIG-003-global-layout.md"), "utf8");
  assert.match(report, /PARTIAL/);
  assert.match(report, /visuel.*navigateur|comparaison visuelle/i);
  assert.match(report, /session réelle/i);
});
