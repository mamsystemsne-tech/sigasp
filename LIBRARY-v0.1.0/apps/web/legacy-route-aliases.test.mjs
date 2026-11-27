import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

const aliases = [
  {
    route: "/",
    source: "TEMPLATE/apps/web/app/page.jsx",
    page: "app/page.js",
    destination: "/dashboard/v1",
  },
  {
    route: "/forms/input-group",
    source: "TEMPLATE/apps/web/app/forms/input-group/page.jsx",
    page: "app/(protected)/forms/input-group/page.js",
    destination: "/forms/input-groups",
  },
  {
    route: "/forms/tag-input",
    source: "TEMPLATE/apps/web/app/forms/tag-input/page.jsx",
    page: "app/(protected)/forms/tag-input/page.js",
    destination: "/forms/tags",
  },
];

for (const alias of aliases) {
  test(`${alias.route} redirects to its canonical LIBRARY route`, async () => {
    const historicalPage = await readFile(path.join(projectRoot, alias.source), "utf8");
    const page = await readFile(path.join(root, alias.page), "utf8");
    const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

    assert.match(historicalPage, /redirect\(/);
    assert.match(page, /import \{ redirect \} from "next\/navigation"/);
    assert.ok(page.includes(`redirect("${alias.destination}")`));

    const route = matrix.routes.find((item) => item.source_route === alias.route);
    assert.ok(route, `missing ${alias.route} in route matrix`);
    assert.equal(route.target_route, alias.destination);
    assert.equal(route.target_reference, `apps/web/${alias.page}`);
    assert.equal(route.status, "migrated-route-alias");
  });
}

test("legacy invoice edit URL redirects to the existing detail route with its ID", async () => {
  const historicalPage = await readFile(path.join(projectRoot, "TEMPLATE/apps/web/app/invoice/edit/[id]/page.jsx"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/invoice/edit/[id]/page.js"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(historicalPage, /InvoiceDetailPage/);
  assert.match(page, /const \{ id \} = await params/);
  assert.match(page, /redirect\(`\/invoice\/\$\{encodeURIComponent\(id\)\}`\)/);

  const route = matrix.routes.find((item) => item.source_route === "/invoice/edit/[id]");
  assert.ok(route, "missing invoice edit alias in route matrix");
  assert.equal(route.target_route, "/invoice/[id]");
  assert.equal(route.target_reference, "apps/web/app/(protected)/invoice/edit/[id]/page.js");
  assert.equal(route.status, "migrated-route-alias");
});

test("aliases remain behind server-side authentication and matrix totals match", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);

  const completed = matrix.routes.filter((route) => !route.status.startsWith("in-progress") && route.status !== "ui-structure-migrated-validation-pending").length;
  const inProgress = matrix.routes.filter((route) => route.status.startsWith("in-progress")).length;
  const pending = matrix.routes.filter((route) => route.status === "ui-structure-migrated-validation-pending").length;
  assert.equal(matrix.source_route_count, matrix.routes.length);
  assert.equal(matrix.completed_in_new_target, completed);
  assert.equal(matrix.in_progress_in_new_target, inProgress);
  assert.equal(matrix.pending, pending);
});

test("every migration matrix source and target reference exists in its own project tree", async () => {
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const sourceReferences = new Set();
  const targetReferences = new Set();

  for (const route of matrix.routes) {
    assert.ok(route.source_reference, `missing source reference for ${route.source_route}`);
    assert.ok(route.target_reference, `missing target reference for ${route.source_route}`);

    const references = [route.source_reference, ...(route.additional_source_references || [])];
    for (const reference of references.flatMap((value) => value.split(";"))) {
      const sourcePath = reference.trim().replace(/\s+\(.*$/u, "");
      if (sourcePath.startsWith("TEMPLATE/")) sourceReferences.add(sourcePath);
    }

    targetReferences.add(route.target_reference);
  }

  assert.ok(sourceReferences.size > 0, "the matrix must point to Gull or historical source files");
  assert.equal(matrix.routes.length, 104, "review the expected source route inventory when it changes");

  for (const reference of sourceReferences) {
    await stat(path.join(projectRoot, reference)).catch(() => {
      assert.fail(`missing migration source reference: ${reference}`);
    });
  }

  for (const reference of targetReferences) {
    await stat(path.join(projectRoot, reference)).catch(() => {
      assert.fail(`missing migration target reference: ${reference}`);
    });
  }
});
