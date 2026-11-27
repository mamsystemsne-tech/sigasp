import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("layout3 board has a distinct protected target with source columns and safe empty states", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/layout3/board.html"), "utf8");
  const route = await readFile(path.join(root, "app/(protected)/uikits/board/page.js"), "utf8");
  const page = await readFile(path.join(root, "components/uikit/BoardPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const entry = matrix.routes.find((item) => item.target_route === "/uikits/board");

  for (const column of ["Review", "Feedback", "To Do"]) assert.ok(source.includes(`>${column}</p>`));
  assert.equal((source.match(/<p class="card-title m-0">(?:Review|Feedback|To Do)<\/p>/g) ?? []).length, 4);
  assert.match(route, /BoardPage/);
  assert.match(page, /review-secondary/);
  assert.match(page, /xl:grid-cols-4/);
  assert.equal((page.match(/title: "Review"/g) ?? []).length, 2);
  assert.match(page, /Feedback/);
  assert.match(page, /To Do/);
  assert.match(page, /Aucun élément disponible/);
  assert.doesNotMatch(page, /Privacy\.file|Product out of stock/);
  assert.match(shell, /href: "\/uikits\/board"/);
  assert.ok(entry?.source_reference.includes("TEMPLATE/gull/html/src/layout3/board.html"));
  assert.equal(entry.status, "migrated-partial-empty-board-no-data-contract");
});

test("jsTree examples use local accessible disclosures and omit unconfigured network loaders", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/layout3/jsTree.html"), "utf8");
  const route = await readFile(path.join(root, "app/(protected)/uikits/tree/page.js"), "utf8");
  const page = await readFile(path.join(root, "components/uikit/TreeShowcase.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const entry = matrix.routes.find((item) => item.target_route === "/uikits/tree");

  for (const section of ["HTML demo", "Inline data demo", "Data format demo", "AJAX demo", "Lazy loading demo", "Callback function data demo", "Interaction and events demo"]) {
    assert.ok(source.includes(section), `missing source section ${section}`);
  }
  assert.match(route, /TreeShowcase/);
  assert.match(page, /aria-expanded=\{expanded\}/);
  assert.match(page, /data-tree-node=\{node\.id\} tabIndex=\{selected === node\.id \? 0 : -1\}/);
  assert.match(page, /\["ArrowDown", "ArrowUp", "Home", "End"\]/);
  assert.match(page, /event\.currentTarget\.querySelectorAll\("\[data-tree-node\]"\)/);
  assert.match(page, /nodes\[nextIndex\]\.focus\(\)/);
  assert.match(page, /const \[htmlSelected, setHtmlSelected\] = useState\("child-1"\)/);
  assert.match(page, /const \[inlineSelected, setInlineSelected\] = useState\("child-1"\)/);
  assert.match(page, /<Tree selected=\{htmlSelected\} onSelect=\{setHtmlSelected\}/);
  assert.match(page, /<Tree selected=\{inlineSelected\} onSelect=\{setInlineSelected\}/);
  assert.match(page, /setHtmlSelected\("child-1"\)/);
  assert.match(page, /<section className="grid min-w-0 gap-4 xl:grid-cols-2"/);
  assert.equal((page.match(/<article className="min-w-0 rounded-xl border/g) ?? []).length, 7);
  for (const section of ["HTML demo", "Inline data demo", "Data format demo", "AJAX demo", "Lazy loading demo", "Callback function data demo", "Interaction and events demo"]) assert.ok(page.includes(section), `target is missing distinct section ${section}`);
  assert.equal((page.match(/<article /g) ?? []).length, 7);
  assert.match(page, /Child node 1/);
  assert.match(page, /aucune requête n’est envoyée/);
  assert.doesNotMatch(page, /fetch\(|https?:\/\//);
  assert.match(shell, /href: "\/uikits\/tree"/);
  assert.ok(entry?.source_reference.includes("TEMPLATE/gull/html/src/layout3/jsTree.html"));
  assert.equal(entry.status, "ui-structure-migrated-validation-pending");
});
