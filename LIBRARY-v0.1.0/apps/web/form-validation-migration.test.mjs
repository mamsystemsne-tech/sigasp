import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("form validation route follows Gull HTML without submitting user data", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/form.validation.html"), "utf8");
  const sourceScript = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/assets/js/form.validation.script.js"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/forms/validation/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/forms/FormValidationPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  for (const field of ["First name", "Last name", "Username", "City", "State", "Zip", "Agree to terms and conditions"]) {
    assert.ok(source.includes(field), `missing Gull source control: ${field}`);
  }
  for (const label of ["Prénom", "Nom", "Nom d’utilisateur", "Ville", "Région", "Code postal", "J’accepte les conditions de l’exemple"]) {
    assert.ok(component.includes(label), `missing localized validation control: ${label}`);
  }
  assert.match(sourceScript, /checkValidity/);
  assert.match(page, /FormValidationPage/);
  assert.match(component, /noValidate/);
  assert.match(component, /checkValidity\(\)/);
  assert.match(component, /event\.preventDefault\(\)/);
  assert.match(component, /aria-invalid/);
  assert.match(component, /aria-live="polite"/);
  assert.match(component, /rounded-s-md border border-e-0/);
  assert.match(component, /rounded-s-none/);
  assert.doesNotMatch(component, /rounded-l-md|rounded-l-none|border-r-0/);
  assert.match(component, /Aucune donnée n’a été envoyée ni enregistrée/);
  assert.match(component, /Aucun formulaire n’est envoyé/);
  assert.doesNotMatch(component, /\bfetch\s*\(|axios|\/api\//i);
  assert.match(shell, /label: "Validation des formulaires", href: "\/forms\/validation"/);

  const route = matrix.routes.find((item) => item.source_route === "/forms/validation");
  assert.equal(route.source_reference, "TEMPLATE/gull/html/src/form.validation.html; TEMPLATE/gull/html/src/assets/js/form.validation.script.js");
  assert.equal(route.target_reference, "apps/web/app/(protected)/forms/validation/page.js");
  assert.match(route.status, /migrated/);
});

test("form validation route is protected and no Angular validation route is claimed", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);

  for (const edition of ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"]) {
    const routes = await readFile(path.join(projectRoot, `TEMPLATE/gull/${edition}/src/app/views/forms/forms-routing.module.ts`), "utf8");
    assert.doesNotMatch(routes, /path:\s*['"]validation['"]/);
  }
});
