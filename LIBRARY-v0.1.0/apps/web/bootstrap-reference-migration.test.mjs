import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(root, "../..");
const routes = [
  ["/uikits/typography", "typography.html", "uikits/typography/page.js", "typography"],
  ["/uikits/colors", "b4.colors.html", "uikits/colors/page.js", "colors"],
  ["/uikits/display", "b4.display.html", "uikits/display/page.js", "display"],
  ["/uikits/flex", "b4.flex.html", "uikits/flex/page.js", "flex"],
];

test("Bootstrap reference HTML pages have dedicated protected targets", async () => {
  const matrix = JSON.parse(await readFile(path.join(project, "docs/migration/route-matrix.json"), "utf8"));
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  const component = await readFile(path.join(root, "components/uikit/BootstrapReferencePage.jsx"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(component, /flex-wrap/);
  assert.match(component, /xl:grid-cols-3/);

  for (const [route, source, page, variant] of routes) {
    const row = matrix.routes.find((entry) => entry.source_route === route);
    const sourceHtml = await readFile(path.join(project, "TEMPLATE/gull/html/src", source), "utf8");
    const target = await readFile(path.join(root, "app/(protected)", page), "utf8");
    assert.ok(sourceHtml.includes("<html"));
    assert.match(target, new RegExp(`page="${variant}"`));
    assert.ok(row);
    assert.equal(row.source_reference, `TEMPLATE/gull/html/src/${source}`);
    assert.equal(row.target_reference, `apps/web/app/(protected)/${page}`);
    const expectedStatus = route === "/uikits/typography"
      ? "migrated-partial-typography-layout-shell-review-pending"
      : route === "/uikits/colors"
        ? "migrated-partial-colors-layout-shell-review-pending"
        : route === "/uikits/display"
          ? "migrated-responsive-visual-validated-static-display"
          : route === "/uikits/flex"
            ? "migrated-responsive-visual-validated-static-flex"
          : "ui-structure-migrated-validation-pending";
    assert.equal(row.status, expectedStatus);
    assert.doesNotMatch(target, /TEMPLATE\//);
  }

  const typographySource = await readFile(path.join(project, "TEMPLATE/gull/html/src/typography.html"), "utf8");
  const colorsSource = await readFile(path.join(project, "TEMPLATE/gull/html/src/b4.colors.html"), "utf8");
  const gullTheme = await readFile(path.join(project, "TEMPLATE/gull/html/src/assets/styles/css/themes/lite-purple.min.css"), "utf8");
  const typographyEditions = ["typography.html", ...["layout1", "layout2", "layout3", "layout4"].map((layout) => `${layout}/typography.html`)];
  for (const edition of typographyEditions) {
    const html = edition === "typography.html" ? typographySource : await readFile(path.join(project, "TEMPLATE/gull/html/src", edition), "utf8");
    assert.equal((html.match(/class="card-title">(?:Headings|General|Text|Link|Divider)<\/h3>/g) ?? []).length, 5);
    assert.equal((html.match(/class="blockquote"/g) ?? []).length, 2);
    assert.match(html, /display-3/);
  }
  assert.match(component, /function TypographySamples\(\)[\s\S]*?<Panel title="Headings">[\s\S]*?<Panel title="General">[\s\S]*?<Panel title="Text">[\s\S]*?<Panel title="Link">[\s\S]*?<Panel title="Divider">/);
  for (const heading of ["Colors", "Link Colors", "Background Colors"]) assert.ok(colorsSource.includes(`>${heading}</h5>`));
  assert.equal((colorsSource.match(/<p class="text-(?:primary|secondary|success|danger|warning|info|light|dark|muted|white)(?: bg-dark)?">/g) ?? []).length, 10);
  assert.equal((colorsSource.match(/<a href="#" class="text-(?:primary|secondary|success|danger|warning|info|light|dark|muted|white)(?: bg-dark)?">/g) ?? []).length, 10);
  assert.equal((colorsSource.match(/<div class="p-3 mb-2 bg-(?:primary|secondary|success|danger|warning|info|light|dark|white) text-(?:white|dark)">/g) ?? []).length, 9);
  assert.match(gullTheme, /--primary:#639;--secondary:#52495a;--success:#4caf50;--info:#003473;--warning:#ffc107;--danger:#f44336/);
  assert.match(component, /\["primary", "#663399"\], \["secondary", "#52495a"\], \["success", "#4caf50"\]/);
  assert.match(component, /\["info", "#003473"\]/);
  assert.match(component, /aria-labelledby="text-colors-heading"[\s\S]*?>\.text-\{name\}</);
  assert.match(component, /aria-labelledby="link-colors-heading"[\s\S]*?href="\/uikits\/colors#link-colors-heading"/);
  assert.match(component, /aria-labelledby="background-colors-heading"[\s\S]*?>\.bg-\{name\}</);
  const displaySource = await readFile(path.join(project, "TEMPLATE/gull/html/src/b4.display.html"), "utf8");
  assert.equal((displaySource.match(/<td>(?:Hidden|Visible)[^<]*<\/td>/g) ?? []).length, 12);
  assert.equal((displaySource.match(/<li class="list-group-item"><code>\.d-print-[^<]+<\/code><\/li>/g) ?? []).length, 9);
  for (const heading of ["Display Features", "How it works", "Examples", "Hiding elements", "Display In Print"]) assert.ok(displaySource.includes(`>${heading}</h4>`));
  assert.match(component, /aria-labelledby="display-features-heading"[\s\S]*?aria-labelledby="display-examples-heading"[\s\S]*?aria-labelledby="hide-elements-heading"[\s\S]*?<Panel title="Display In Print">/);
  assert.equal((component.match(/\["(?:Hidden|Visible)[^\]]*, "\.d-/g) ?? []).length, 12);
  const displayComponent = component.slice(component.indexOf("function DisplaySamples"), component.indexOf("function FlexSamples"));
  assert.equal((displayComponent.match(/"\.d-print-(?:none|inline(?:-block|-flex)?|block|table(?:-row|-cell)?|flex)"/g) ?? []).length, 9);
  const flexSource = await readFile(path.join(project, "TEMPLATE/gull/html/src/b4.flex.html"), "utf8");
  assert.equal((flexSource.match(/<li class="list-group-item"><code>\.d-(?:flex|inline-flex|sm-flex|sm-inline-flex|md-flex|md-inline-flex|lg-flex|lg-inline-flex|xl-flex|xl-inline-flex)<\/code><\/li>/g) ?? []).length, 10);
  assert.equal((flexSource.match(/<li class="list-group-item"><code>\.flex-(?:row|row-reverse|column|column-reverse|sm-row|sm-row-reverse|sm-column|sm-column-reverse|md-row|md-row-reverse|md-column|md-column-reverse|lg-row|lg-row-reverse|lg-column|lg-column-reverse|xl-row|xl-row-reverse|xl-column|xl-column-reverse)<\/code><\/li>/g) ?? []).length, 20);
  assert.equal((flexSource.match(/<div class="d-flex flex-(?:row|row-reverse|column|column-reverse) [^"]+">/g) ?? []).length, 4);
  assert.match(component, /const responsiveDisplay = \[[\s\S]*?const directionUtilities = \["", "sm-", "md-", "lg-", "xl-"\][\s\S]*?\["row", "row-reverse", "column", "column-reverse"\]/);
  assert.match(component, /aria-label="Responsive flex display utilities"[\s\S]*?aria-label="Responsive flex direction utilities"[\s\S]*?aria-label="Print and flex display utilities"/);
  assert.match(component, /page === "typography" \|\| page === "display" \|\| page === "flex" \? <Sample \/>/);
});
