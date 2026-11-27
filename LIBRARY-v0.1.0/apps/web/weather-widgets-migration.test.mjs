import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("weather card variants map to a separate provider-aware page without sample forecasts", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/weather-card.html"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/widgets/weather/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/widgets/WeatherWidgetsPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(source, /Weather App/);
  for (const sample of ["Lester, London", "California", "Day Rain", "Sunny"]) assert.ok(source.includes(sample));
  assert.match(page, /WeatherWidgetsPage/);
  assert.equal((component.match(/title: "/g) ?? []).length, 6);
  assert.match(component, /Aucune donnée météo disponible/);
  assert.match(component, /fournisseur de météo/);
  assert.doesNotMatch(component, /California|Lester|London|Korea|29°|38/);
  assert.match(shell, /href: "\/widgets\/weather"/);

  const route = matrix.routes.find((item) => item.source_route === "/weather-card");
  assert.ok(route);
  assert.equal(route.target_route, "/widgets/weather");
  assert.equal(route.status, "ui-structure-migrated-validation-pending");
});
