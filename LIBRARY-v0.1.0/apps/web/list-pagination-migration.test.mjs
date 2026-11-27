import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(root, "../..");

test("Gull list and pagination references have distinct protected screens", async () => {
  const matrix = JSON.parse(await readFile(path.join(project, "docs/migration/route-matrix.json"), "utf8"));
  const shared = await readFile(path.join(root, "components/uikit/ListPaginationShowcase.jsx"), "utf8");
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(shared, /aria-current/);
  assert.match(shared, /aria-live="polite"/);
  assert.match(shared, /aria-pressed/);
  assert.match(shared, /const \[selectedItem, setSelectedItem\] = useState\(0\)/);
  assert.match(shared, /<Panel title="Liste simple"><ul[^>]+>\{listItems\.map\(\(item\) => <li key=\{item\} className="px-4 py-3 text-sm text-slate-600">/);
  assert.match(shared, /aria-pressed=\{selectedItem === i\}/);
  assert.doesNotMatch(shared, /setSelectedItem\(i\)[\s\S]{0,250}<Panel title="Liste simple/);
  for (const [route, source, target, exportName] of [
    ["/uikits/lists", "lists.html", "uikits/lists/page.js", "ListsShowcase"],
    ["/uikits/pagination", "pagination.html", "uikits/pagination/page.js", "PaginationShowcase"],
  ]) {
    const row = matrix.routes.find((item) => item.source_route === route);
    const html = await readFile(path.join(project, "TEMPLATE/gull/html/src", source), "utf8");
    const page = await readFile(path.join(root, "app/(protected)", target), "utf8");
    assert.match(html, /<h1>/);
    assert.match(page, new RegExp(exportName));
    assert.equal(row.source_reference, `TEMPLATE/gull/html/src/${source}`);
    assert.equal(row.target_reference, `apps/web/app/(protected)/${target}`);
    assert.equal(row.status, "ui-structure-migrated-validation-pending");
  }
});
