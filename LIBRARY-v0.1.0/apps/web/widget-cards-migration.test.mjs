import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("widget card gallery maps its Gull sections without profile or weather samples", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/widget-card.html"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/widgets/card/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/widgets/WidgetCardsPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(source, /Widget Card/);
  for (const family of ["Gull Admin", "Sunny", "Timeline", "Contact Form"]) assert.ok(source.includes(family));
  for (const family of ["Profile cards", "Weather cards", "Timeline", "Contact form"]) assert.ok(component.includes(family));
  assert.match(component, /Aucune source météo n’est configurée/);
  assert.match(component, /L’envoi de messages n’est pas activé/);
  assert.match(page, /WidgetCardsPage/);
  assert.match(shell, /href: "\/widgets\/card"/);
  assert.doesNotMatch(component, /Anna Strong|Korea|32 o|\$\d/);

  const route = matrix.routes.find((item) => item.source_route === "/widgets/card");
  assert.ok(route);
  assert.equal(route.target_route, "/widgets/card");
  assert.equal(route.status, "ui-structure-migrated-validation-pending");
});
