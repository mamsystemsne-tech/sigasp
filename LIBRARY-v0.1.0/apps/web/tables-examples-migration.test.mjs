import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");
const variants = ["filter", "full", "list", "paging"];

test("Gull table variants use dedicated protected routes and are discoverable", async () => {
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  for (const variant of variants) {
    const page = await readFile(path.join(root, `app/(protected)/tables/${variant}/page.js`), "utf8");
    const source = await readFile(path.join(projectRoot, `TEMPLATE/apps/web/app/tables/${variant}/page.jsx`), "utf8");
    assert.match(source, /FeaturePage|DataTable/);
    assert.match(page, new RegExp(`variant=\"${variant}\"`));
    assert.match(shell, new RegExp(`href: \"/tables/${variant}\"`));

    const route = matrix.routes.find((item) => item.source_route === `/tables/${variant}`);
    assert.ok(route, `missing table ${variant} route in matrix`);
    assert.equal(route.target_reference, `apps/web/app/(protected)/tables/${variant}/page.js`);
    assert.match(route.status, /migrated/);
  }

  const fullSources = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];
  const [largeTemplate, compactTemplate] = await Promise.all(fullSources.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/data-tables/fullscreen-table/fullscreen-table.component.html`),
    "utf8",
  )));
  const [largeController, compactController] = await Promise.all(fullSources.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/data-tables/fullscreen-table/fullscreen-table.component.ts`),
    "utf8",
  )));
  const fullComponent = await readFile(path.join(root, "components/tables/TableExamplesPage.jsx"), "utf8");
  const fullRoute = matrix.routes.find((item) => item.source_route === "/tables/full");

  assert.equal(largeTemplate, compactTemplate, "Angular fullscreen table templates should match across editions");
  assert.equal(largeController, compactController, "Angular fullscreen table controllers should match across editions");
  for (const column of ["Thumbnail", "Title", "Category", "Description"]) {
    assert.ok(largeTemplate.includes(column), `missing Angular Gull fullscreen column: ${column}`);
    assert.ok(fullComponent.includes(column), `missing migrated Gull fullscreen column: ${column}`);
  }
  assert.match(largeTemplate, /calc\(100vh - 270px\)/);
  assert.match(largeController, /getProducts\(\)/);
  assert.match(fullComponent, /calc\(100vh - 270px\)/);
  assert.match(fullRoute.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/data-tables\/fullscreen-table\/fullscreen-table\.component\.html/);
  assert.match(fullRoute.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/data-tables\/fullscreen-table\/fullscreen-table\.component\.html/);

  const [largeFilterTemplate, compactFilterTemplate] = await Promise.all(fullSources.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/data-tables/filter-table/filter-table.component.html`),
    "utf8",
  )));
  const [largeFilterController, compactFilterController] = await Promise.all(fullSources.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/data-tables/filter-table/filter-table.component.ts`),
    "utf8",
  )));
  const filterRoute = matrix.routes.find((item) => item.source_route === "/tables/filter");

  assert.equal(largeFilterTemplate, compactFilterTemplate, "Angular filter table templates should match across editions");
  assert.equal(largeFilterController, compactFilterController, "Angular filter table controllers should match across editions");
  for (const marker of ["Search Products", "Thumbnail", "Title", "Category", "Description"]) {
    assert.ok(largeFilterTemplate.includes(marker), `missing Angular Gull filter-table marker: ${marker}`);
  }
  assert.match(largeFilterController, /getProducts\(\)/);
  assert.match(largeFilterController, /debounceTime\(200\)/);
  assert.match(filterRoute.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/data-tables\/filter-table\/filter-table\.component\.html/);
  assert.match(filterRoute.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/data-tables\/filter-table\/filter-table\.component\.ts/);
  assert.match(filterRoute.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/data-tables\/filter-table\/filter-table\.component\.html/);
  assert.match(filterRoute.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/data-tables\/filter-table\/filter-table\.component\.ts/);
  assert.match(filterRoute.source_reference, /shared\/services\/product\.service\.ts/);

  const [largePagingTemplate, compactPagingTemplate] = await Promise.all(fullSources.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/data-tables/paging-table/paging-table.component.html`),
    "utf8",
  )));
  const [largePagingController, compactPagingController] = await Promise.all(fullSources.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/data-tables/paging-table/paging-table.component.ts`),
    "utf8",
  )));
  const pagingRoute = matrix.routes.find((item) => item.source_route === "/tables/paging");

  assert.equal(largePagingTemplate, compactPagingTemplate, "Angular paging templates should match across editions");
  assert.equal(largePagingController, compactPagingController, "Angular paging controllers should match across editions");
  for (const marker of ["Paging", "Thumbnail", "Title", "Category", "Description"]) {
    assert.ok(largePagingTemplate.includes(marker), `missing Angular Gull paging marker: ${marker}`);
  }
  assert.match(largePagingTemplate, /\[limit\]="10"/);
  assert.match(largePagingTemplate, /calc\(100vh - 270px\)/);
  assert.match(largePagingController, /getProducts\(\)/);
  assert.match(pagingRoute.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/data-tables\/paging-table\/paging-table\.component\.html/);
  assert.match(pagingRoute.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/data-tables\/paging-table\/paging-table\.component\.ts/);
  assert.match(pagingRoute.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/data-tables\/paging-table\/paging-table\.component\.html/);
  assert.match(pagingRoute.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/data-tables\/paging-table\/paging-table\.component\.ts/);
  assert.match(pagingRoute.source_reference, /shared\/services\/product\.service\.ts/);

  const [largeListTemplate, compactListTemplate] = await Promise.all(fullSources.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/data-tables/list-pagination/list-pagination.component.html`),
    "utf8",
  )));
  const [largeListController, compactListController] = await Promise.all(fullSources.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/data-tables/list-pagination/list-pagination.component.ts`),
    "utf8",
  )));
  const listRoute = matrix.routes.find((item) => item.source_route === "/tables/list");

  assert.equal(largeListTemplate, compactListTemplate, "Angular list templates should match across editions");
  assert.equal(largeListController, compactListController, "Angular list controllers should match across editions");
  for (const marker of ["viewMode === 'grid'", "viewMode === 'list'", "pageSize", "pageChange", "item.name", "item.photo"]) {
    assert.ok(largeListTemplate.includes(marker), `missing Angular Gull list marker: ${marker}`);
  }
  assert.match(largeListController, /pageSize = 8/);
  assert.match(largeListController, /getProducts\(\)/);
  assert.match(largeListController, /selectAll/);
  assert.match(listRoute.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/data-tables\/list-pagination\/list-pagination\.component\.html/);
  assert.match(listRoute.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/data-tables\/list-pagination\/list-pagination\.component\.ts/);
  assert.match(listRoute.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/data-tables\/list-pagination\/list-pagination\.component\.html/);
  assert.match(listRoute.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/data-tables\/list-pagination\/list-pagination\.component\.ts/);
  assert.match(listRoute.source_reference, /shared\/services\/data-layer\.service\.ts/);

  const tableComponent = await readFile(path.join(root, "components/tables/TableExamplesPage.jsx"), "utf8");
  assert.match(tableComponent, /aria-label="Vue en grille"/);
  assert.match(tableComponent, /aria-label="Vue en liste"/);
  assert.match(tableComponent, /aria-pressed=\{listView === "grid"\}/);
  assert.match(tableComponent, /aria-pressed=\{listView === "list"\}/);
  assert.match(tableComponent, /setListView\("grid"\)/);
  assert.match(tableComponent, /setListView\("list"\)/);
  assert.match(tableComponent, /8 produits par page/);
  assert.match(tableComponent, /Sélection indisponible/);
});

test("table examples do not render Gull sample business rows and gate unavailable actions", async () => {
  const component = await readFile(path.join(root, "components/tables/TableExamplesPage.jsx"), "utf8");
  assert.match(component, /Aucune donnée à afficher/);
  assert.match(component, /Les lignes d’exemple Gull ne sont pas des données réelles/);
  assert.match(component, /disabled/);
  assert.match(component, /setFullscreen/);
  assert.match(component, /fixed inset-2 z-40/);
  assert.doesNotMatch(component, /ALPHA-01|A-100|INV-1001|GAMMA-03/);
});

test("all table variants remain behind the protected server layout", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\(\"\/login\?reason=unauthenticated\"\)/);
});

test("route matrix totals stay consistent after adding table variants", async () => {
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const completed = matrix.routes.filter((route) => !route.status.startsWith("in-progress") && route.status !== "ui-structure-migrated-validation-pending").length;
  const inProgress = matrix.routes.filter((route) => route.status.startsWith("in-progress")).length;
  const pending = matrix.routes.filter((route) => route.status === "ui-structure-migrated-validation-pending").length;

  assert.equal(matrix.source_route_count, matrix.routes.length);
  assert.equal(matrix.completed_in_new_target, completed);
  assert.equal(matrix.in_progress_in_new_target, inProgress);
  assert.equal(matrix.pending, pending);
});
