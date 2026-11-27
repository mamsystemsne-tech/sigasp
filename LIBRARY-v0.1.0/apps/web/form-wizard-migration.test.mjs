import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("Form wizard maps Gull steps, themes and controls without sample personal or payment data", async () => {
  const layouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];
  const [largeTemplate, compactTemplate] = await Promise.all(layouts.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/forms/wizard/wizard.component.html`),
    "utf8",
  )));
  const [largeController, compactController] = await Promise.all(layouts.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/forms/wizard/wizard.component.ts`),
    "utf8",
  )));
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/smart.wizard.html"), "utf8");
  const script = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/assets/js/smart.wizard.script.js"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/forms/wizard/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/forms/FormWizardPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.equal(largeTemplate, compactTemplate, "Angular wizard templates should match across editions");
  assert.equal(largeController, compactController, "Angular wizard controllers should match across editions");
  for (const marker of ["Basic Info", "Company info", "Employees", "Company age", "Payment Info", "Security code", "Final"]) {
    assert.ok(largeTemplate.includes(marker), `missing Angular Gull wizard marker: ${marker}`);
  }
  for (const marker of ["Informations générales", "Entreprise", "Équipe", "Ancienneté de l’entreprise", "Étape 3 — omise", "Fin du parcours"]) {
    assert.ok(component.includes(marker), `missing migrated wizard content: ${marker}`);
  }
  assert.match(component, /informations de carte et un code de sécurité/);
  assert.match(component, /champs nom, adresse e-mail et téléphone ne sont pas repris/);
  assert.match(component, /defaultChecked/);
  assert.match(source, /<h1>Smart Wizard<\/h1>/);
  for (const step of ["#step-1", "#step-2", "#step-3", "#step-4"]) assert.ok(source.includes(step));
  for (const theme of ["default", "arrows", "circles", "dots"]) {
    assert.ok(source.includes(`value="${theme}"`), `missing Gull theme: ${theme}`);
    assert.ok(component.includes(`"${theme}"`), `missing target theme: ${theme}`);
  }
  for (const control of ["Go Previous", "Go Next", "Reset Wizard"]) {
    assert.ok(source.includes(control), `missing Gull control: ${control}`);
  }
  for (const control of ["Étape précédente", "Étape suivante", "Réinitialiser l’assistant", "Suivant", "Terminer"]) {
    assert.ok(component.includes(control), `missing localized wizard control: ${control}`);
  }
  assert.match(script, /alert\('Finish Clicked'\)/);
  assert.match(script, /smartWizard\("next"\)/);
  assert.match(script, /smartWizard\("prev"\)/);
  assert.match(page, /FormWizardPage/);
  assert.match(component, /aria-current=\{active \? "step" : undefined\}/);
  assert.match(component, /aria-expanded|aria-current/);
  assert.match(component, /border-s-4/);
  assert.match(component, /py-2 text-start transition/);
  assert.doesNotMatch(component, /border-l-4|text-left/);
  assert.match(component, /Aucune donnée n’a été envoyée ou enregistrée/);
  assert.match(component, /Réinitialiser l’assistant/);
  assert.match(shell, /label: "Assistant à étapes", href: "\/forms\/wizard", icon: ListChecks, migrated: true/);
  assert.doesNotMatch(component, /type=["']password|type=["']email|credit|payment|example@example\.com|Tim Smith|window\.alert|alert\(/i);
  assert.doesNotMatch(component, /fetch\(|FormData|XMLHttpRequest/);

  const route = matrix.routes.find((item) => item.source_route === "/forms/wizard");
  assert.match(route.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/forms\/wizard\/wizard\.component\.html/);
  assert.match(route.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/forms\/wizard\/wizard\.component\.ts/);
  assert.match(route.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/forms\/wizard\/wizard\.component\.html/);
  assert.match(route.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/forms\/wizard\/wizard\.component\.ts/);
  assert.match(route.source_reference, /TEMPLATE\/gull\/html\/src\/smart\.wizard\.html/);
  assert.equal(route.target_reference, "apps/web/app/(protected)/forms/wizard/page.js");
  assert.match(route.status, /migrated/);
});

test("Form wizard route is protected by the server-side application layout", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});
