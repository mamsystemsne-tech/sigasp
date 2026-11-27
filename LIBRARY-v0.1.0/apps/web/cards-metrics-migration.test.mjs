import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");
const sourceLayouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];

test("metrics cards preserve both Gull layouts without exposing demonstration data", async () => {
  const sources = await Promise.all(sourceLayouts.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/ui-kits/card-metrics/card-metrics.component.html`),
    "utf8",
  )));
  const component = await readFile(path.join(root, "components/uikit/CardsMetricsPage.jsx"), "utf8");
  const logicSources = await Promise.all(sourceLayouts.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/ui-kits/card-metrics/card-metrics.component.ts`),
    "utf8",
  )));

  assert.equal(sources[0], sources[1]);
  assert.equal(logicSources[0], logicSources[1]);
  assert.equal((sources[0].match(/class="col-md-3/g) ?? []).length, 18);

  for (const source of sources) {
    for (const marker of [
      "Server status region 1",
      "Taffic in last 24h",
      "Storage Usage",
      "Registration/Subscription",
      "Project Completion Rate",
    ]) {
      assert.ok(source.includes(marker), `Gull source is missing ${marker}`);
    }
    assert.equal((source.match(/\[options\]=\[/g) ?? []).length, 0);
    assert.equal((source.match(/echarts \[options\]/g) ?? []).length, 10);
  }

  for (const pattern of [
    /const serverRegions = \[/,
    /const trafficPeriods = \[/,
    /const usageMetrics = \[/,
    /const distributionMetrics = \[/,
    /Exemples de disponibilité des serveurs/,
    /Exemples de métriques de trafic/,
    /Exemples de métriques d’utilisation/,
    /Exemples de métriques de répartition/,
    /Exemples de taux d’avancement/,
    /role="img"/,
    /Aucune source de supervision connectée/,
    /Aucune donnée connectée/,
    /Inconnu/,
  ]) {
    assert.match(component, pattern);
  }

  assert.doesNotMatch(component, /18,243|84\.2K|412|0\.8%|13,?000|65058|165058|1065058|50%|90%|20\/80|40\/60|15%|Last down/);
});

test("metrics route maps to Gull sources and remains behind server authentication", async () => {
  const htmlReference = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/card.metrics.html"), "utf8");
  const route = await readFile(path.join(root, "app/(protected)/uikits/cards-metrics/page.js"), "utf8");
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const entry = matrix.routes.find((item) => item.source_route === "/uikits/cards-metrics");

  assert.match(route, /CardsMetricsPage/);
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
  assert.ok(entry);
  assert.match(htmlReference, /<h1>Card metrics<\/h1>/);
  assert.ok(entry.source_reference.includes("TEMPLATE/gull/html/src/card.metrics.html"));
  assert.match(entry.source_reference, /Gull-layout-sidebar-large/);
  assert.match(entry.source_reference, /Gull-layout-sidebar-compact/);
  assert.equal(entry.target_reference, "apps/web/app/(protected)/uikits/cards-metrics/page.js");
});
