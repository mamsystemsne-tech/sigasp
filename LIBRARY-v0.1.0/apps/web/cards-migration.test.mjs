import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("cards screen matches both Gull editions without shipping sample business or profile data", async () => {
  const component = await readFile(path.join(root, "components/uikit/CardsPage.jsx"), "utf8");
  const htmlReference = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/cards.html"), "utf8");
  const layouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];
  let referenceMarkup;

  for (const layout of layouts) {
    const directory = `TEMPLATE/gull/${layout}/src/app/views/ui-kits/cards`;
    const html = await readFile(path.join(projectRoot, `${directory}/cards.component.html`), "utf8");
    const logic = await readFile(path.join(projectRoot, `${directory}/cards.component.ts`), "utf8");
    referenceMarkup ??= html;
    assert.equal(html, referenceMarkup, `${layout} cards markup should match the other Gull edition`);
    assert.match(html, /card-icon-bg-primary/);
    assert.match(html, /card-icon-big/);
    assert.match(html, /ngb-tab title="Simple"/);
    assert.match(html, /<ng-template ngbTabTitle>Fancy title<\/ng-template>/);
    assert.match(html, /ngb-tab title="Disabled" \[disabled\]="true"/);
    assert.match(html, /card-profile-1/);
    assert.match(html, /card-header/);
    assert.match(html, /card-img-overlay/);
    assert.match(html, /list-group-flush/);
    assert.match(logic, /class CardsComponent/);
  }
  assert.match(htmlReference, /<h1>Cards<\/h1>/);

  for (const label of ["Entrées", "Documents", "Collections", "Activité"]) assert.ok(component.includes(label));
  for (const label of ["Import", "Préférences", "Notifications"]) assert.ok(component.includes(label));
  assert.match(component, /largeIconCards/);
  assert.match(component, /role="tablist"/);
  assert.match(component, /aria-selected=\{selected\}/);
  assert.match(component, /aria-disabled=\{id === "disabled" \|\| undefined\}/);
  assert.match(component, /event\.key === "ArrowRight"/);
  assert.match(component, /event\.key === "ArrowLeft"/);
  assert.match(component, /event\.key === "Home"/);
  assert.match(component, /event\.key === "End"/);
  assert.match(component, /aria-label="Aucune donnée connectée"/);
  for (const label of ["Cartes", "Modèles de cartes Gull", "Cartes à icône", "Carte de profil", "Aperçu du profil", "Titre enrichi", "Désactivé", "Carte avec image en arrière-plan", "Carte avec image et liste"]) {
    assert.ok(component.includes(label), `missing French card label: ${label}`);
  }
  assert.doesNotMatch(component, /Profile preview|Generic card layout|Image overlay card|Image and list card|Featured|Card title text|Card content examples/);
  assert.doesNotMatch(component, /\b205\b|\b4021\b|\bJassica Hike\b|\b12,481\b|\$84\.2K|href="#"/);
  assert.doesNotMatch(component, /fetch\(|axios|localStorage|sessionStorage/);

  await access(path.join(root, "public/gull-assets/images/photo-long-3.jpg"));
  await access(path.join(root, "public/gull-assets/images/photo-wide-4.jpg"));

  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const route = matrix.routes.find((item) => item.source_route === "/uikits/cards");
  assert.ok(route);
  assert.match(route.source_reference, /Gull-layout-sidebar-large/);
  assert.match(route.source_reference, /Gull-layout-sidebar-compact/);
  assert.ok(route.source_reference.includes("TEMPLATE/gull/html/src/cards.html"));
  assert.match(route.validation, /targeted-cards-3-full-web-134-lint-(?:build-)?git-diff-check-pass/);
});
