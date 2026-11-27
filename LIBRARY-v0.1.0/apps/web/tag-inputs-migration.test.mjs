import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { countrySuggestions } from "./lib/forms/country-suggestions.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("Tag inputs route follows Gull variants without jQuery or persistence", async () => {
  const layouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];
  const [largeTemplate, compactTemplate] = await Promise.all(layouts.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/forms/tag-inputs/tag-inputs.component.html`),
    "utf8",
  )));
  const [largeController, compactController] = await Promise.all(layouts.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/forms/tag-inputs/tag-inputs.component.ts`),
    "utf8",
  )));
  const largeCountryData = await readFile(
    path.join(projectRoot, "TEMPLATE/gull/Gull-layout-sidebar-large/src/app/shared/inmemory-db/countries.ts"),
    "utf8",
  );
  const compactCountryData = await readFile(
    path.join(projectRoot, "TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/shared/inmemory-db/countries.ts"),
    "utf8",
  );
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/tag.input.html"), "utf8");
  const script = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/assets/js/tagging.script.js"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/forms/tags/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/forms/TagInputsPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.equal(largeTemplate, compactTemplate, "Angular tag-input templates should match across editions");
  assert.equal(largeController, compactController, "Angular tag-input controllers should match across editions");
  assert.equal(largeCountryData, compactCountryData, "Angular country option sources should match across editions");
  const sourceCountries = [...largeCountryData.matchAll(/\{ display: '((?:\\'|[^'])*)', value: '([^']+)' \}/g)]
    .map(([, display, value]) => ({ display: display.replace(/\\'/g, "'"), value }));
  assert.equal(countrySuggestions.length, 243, "all Gull country suggestions should be bundled locally");
  const normalizedSourceCountries = sourceCountries.map((country) => (
    country.value === "SR" && country.display === "Suridisplay"
      ? { ...country, display: "Suriname" }
      : country
  ));
  assert.deepEqual(countrySuggestions, normalizedSourceCountries, "local suggestions should match the full Gull catalog with known typo corrected");
  assert.equal(countrySuggestions.find(({ value }) => value === "SR")?.display, "Suriname");
  assert.equal(countrySuggestions.some(({ display }) => display === "Suridisplay"), false);
  assert.equal(new Set(countrySuggestions.map(({ value }) => value)).size, countrySuggestions.length);
  for (const section of ["Tag inputs", "Autocomplete"]) {
    assert.ok(largeTemplate.includes(section), `missing Angular Gull section: ${section}`);
  }
  for (const localizedSection of ["Groupes de tags", "Suggestions automatiques"]) {
    assert.ok(component.includes(localizedSection), `missing localized migrated section: ${localizedSection}`);
  }
  assert.match(largeTemplate, /placeholder="Type Country name"/);
  assert.match(largeController, /this\.dl\.getCountries\(\)/);
  assert.match(largeCountryData, /display: 'Bangladesh', value: 'BD'/);
  assert.match(source, /<h1>Tag inputs<\/h1>/);
  for (const section of ["Tags input", "Case sensitive", "Forbidden Words"]) {
    assert.ok(source.includes(section), `missing Gull section: ${section}`);
  }
  for (const localizedLabel of ["Sensible à la casse", "Mots interdits"]) {
    assert.ok(component.includes(localizedLabel), `missing localized tag variant: ${localizedLabel}`);
  }
  assert.match(source, /data-no-duplicate="true"/);
  assert.match(source, /data-case-sensitive="true"/);
  assert.match(script, /\$\("\.tagBox"\)\.tagging\(\)/);
  assert.match(script, /forbidden-words/);
  assert.match(page, /TagInputsPage/);
  assert.match(component, /event\.key === "Enter" \|\| event\.key === ","/);
  assert.match(component, /caseSensitive \? tag === nextTag/);
  assert.match(component, /list=\{suggestions\.length \? `\$\{id\}-suggestions` : undefined\}/);
  assert.match(component, /<datalist id=\{`\$\{id\}-suggestions`\}>/);
  assert.match(component, /243 suggestions statiques du catalogue Gull/);
  assert.match(component, /service API Gull n’est pas connecté/);
  assert.match(component, /Ce tag existe déjà/);
  assert.match(component, /Ce tag n’est pas autorisé/);
  assert.match(component, /aria-live="polite"/);
  assert.match(component, /ne sont pas enregistrés/);
  assert.doesNotMatch(component, /fetch\(|FormData|XMLHttpRequest|tagging\.min\.js/);
  assert.match(shell, /label: "Saisie de tags", href: "\/forms\/tags", icon: Tag, migrated: true/);

  const route = matrix.routes.find((item) => item.source_route === "/forms/tags");
  assert.match(route.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/forms\/tag-inputs\/tag-inputs\.component\.html/);
  assert.match(route.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/forms\/tag-inputs\/tag-inputs\.component\.ts/);
  assert.match(route.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/forms\/tag-inputs\/tag-inputs\.component\.html/);
  assert.match(route.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/forms\/tag-inputs\/tag-inputs\.component\.ts/);
  assert.match(route.source_reference, /Gull-layout-sidebar-large\/src\/app\/shared\/inmemory-db\/countries\.ts/);
  assert.match(route.source_reference, /TEMPLATE\/gull\/html\/src\/tag\.input\.html/);
  assert.equal(route.target_reference, "apps/web/app/(protected)/forms/tags/page.js");
  assert.match(route.validation, /static-country-catalog-243-name-code-pairs-exact-match-large-compact-no-country-api/);
  assert.match(route.status, /migrated/);
});

test("Tag inputs route is protected by the server-side application layout", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});
