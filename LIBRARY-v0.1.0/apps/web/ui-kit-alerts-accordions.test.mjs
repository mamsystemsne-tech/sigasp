import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("alerts and accordions routes map to their sources and stay protected", async () => {
  const alertsSource = await readFile(path.join(projectRoot, "TEMPLATE/apps/web/app/uikits/alerts/page.jsx"), "utf8");
  const alertsHtmlReference = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/alerts.html"), "utf8");
  const sweetAlertsHtmlReference = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/sweet.alerts.html"), "utf8");
  const accordionsSource = await readFile(path.join(projectRoot, "TEMPLATE/apps/web/app/uikits/accordions/page.jsx"), "utf8");

  const alertsPage = await readFile(path.join(root, "app/(protected)/uikits/alerts/page.js"), "utf8");
  const accordionsPage = await readFile(path.join(root, "app/(protected)/uikits/accordions/page.js"), "utf8");
  const alertsComponent = await readFile(path.join(root, "components/ui-kit/AlertsPage.jsx"), "utf8");
  const accordionsComponent = await readFile(path.join(root, "components/ui-kit/AccordionsPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(alertsSource, /Alert|Operation completed successfully|Information message/);
  assert.match(alertsHtmlReference, /<h1>Alerts<\/h1>/);
  assert.match(sweetAlertsHtmlReference, /<h1>Alerts<\/h1>/);
  assert.match(sweetAlertsHtmlReference, /id="alert-confirm"/);
  assert.match(sweetAlertsHtmlReference, /id="with-input"/);
  assert.match(sweetAlertsHtmlReference, /id="with-timer"/);
  assert.match(alertsComponent, /<dialog/);
  assert.match(alertsComponent, /showModal\(\)/);
  assert.match(alertsComponent, /setTimeout\(\(\) => \{/);
  assert.match(alertsComponent, /sweetDialog === "prompt"/);
  assert.match(alertsComponent, /sweetDialog === "confirm"/);
  assert.match(accordionsSource, /Accordions|Presentation|Accessibility/);
  assert.match(alertsPage, /AlertsPage/);
  assert.match(accordionsPage, /AccordionsPage/);
  assert.match(alertsComponent, /role=\{toast\.type === "danger" \? "alert" : "status"\}/);
  assert.match(alertsComponent, /Fermer la bannière/);
  assert.match(accordionsComponent, /aria-expanded|ChevronDown|Titre enrichi/);
  assert.match(accordionsComponent, /role="tablist"/);
  assert.match(shell, /label: "Alertes", href: "\/uikits\/alerts"/);
  assert.match(shell, /label: "Accordéons", href: "\/uikits\/accordions"/);

  for (const route of ["/uikits/alerts", "/uikits/accordions"]) {
    const entry = matrix.routes.find((item) => item.source_route === route);
    assert.ok(entry, `missing route ${route}`);
    assert.equal(entry.target_reference, route === "/uikits/alerts" ? "apps/web/app/(protected)/uikits/alerts/page.js" : "apps/web/app/(protected)/uikits/accordions/page.js");
    assert.match(entry.status, /migrated|in-progress/);
  }
});

test("alerts reproduce both Gull editions and provide dismissible alerts and timed toast variants", async () => {
  const component = await readFile(path.join(root, "components/ui-kit/AlertsPage.jsx"), "utf8");
  const htmlReference = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/alerts.html"), "utf8");
  const styles = await readFile(path.join(root, "app/globals.css"), "utf8");
  const layouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];

  for (const layout of layouts) {
    const directory = `TEMPLATE/gull/${layout}/src/app/views/ui-kits/alerts`;
    const html = await readFile(path.join(projectRoot, `${directory}/alerts.component.html`), "utf8");
    const logic = await readFile(path.join(projectRoot, `${directory}/alerts.component.ts`), "utf8");
    for (const label of ["Ngx Toastr", "Toastr with Progress Bar", "Bootstrap Alerts", "Gull makes developent life easier!"]) {
      assert.ok(html.includes(label), `${layout} is missing ${label}`);
    }
    assert.match(logic, /mainAlert = true/);
    assert.match(logic, /timeOut: 3000/);
    assert.match(logic, /progressBar: true/);
    for (const type of ["success", "info", "warning", "danger", "primary", "dark"]) {
      assert.match(logic, new RegExp(`type: '${type}'`));
    }
  }
  assert.match(htmlReference, /<h1>Alerts<\/h1>/);

  for (const type of ["success", "info", "warning", "danger", "primary", "dark"]) {
    assert.match(component, new RegExp(`type: "${type}"`));
  }
  assert.match(component, /\{ type: "primary", message: "Exemple d’alerte principale\.", className: "border-violet-200 bg-violet-50 text-violet-900", icon: Info \}/);
  assert.match(component, /\{ type: "dark", message: "Exemple d’alerte sombre\.", className: "border-slate-300 bg-slate-100 text-slate-900", icon: BellRing \}/);
  assert.match(component, /mainAlertVisible &&/);
  assert.match(component, /setMainAlertVisible\(false\)/);
  assert.match(component, /useState\(alertTypes\)/);
  assert.match(component, /setAlerts\(\(current\) => current\.filter/);
  assert.match(component, /setAlertCards\(\(current\) => current\.filter/);
  assert.match(component, /toastDuration = 3000/);
  assert.match(component, /window\.setTimeout/);
  assert.match(component, /window\.clearTimeout/);
  assert.match(component, /timers\.current\.clear\(\)/);
  assert.match(component, /progressBar|toast\.progress/);
  assert.match(component, /role=\{toast\.type === "danger" \? "alert" : "status"\}/);
  assert.match(component, /aria-live="polite"/);
  assert.match(component, /aria-label=\{label\}/);
  for (const label of ["États de notification", "Notifications temporaires", "Notifications avec barre de progression", "Cartes d’alerte"]) {
    assert.ok(component.includes(label), `missing localized alert label: ${label}`);
  }
  assert.ok(component.includes("Afficher {alertLabels[type].toLocaleLowerCase()}"));
  assert.doesNotMatch(component, /fetch\(|axios|localStorage|sessionStorage/);
  assert.match(styles, /@keyframes alert-toast-progress/);
  assert.match(styles, /prefers-reduced-motion:\s*reduce/);

  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const route = matrix.routes.find((item) => item.source_route === "/uikits/alerts");
  assert.ok(route);
  assert.match(route.source_reference, /Gull-layout-sidebar-large/);
  assert.match(route.source_reference, /Gull-layout-sidebar-compact/);
  assert.match(route.validation, /gull-alerts-two-editions-html-reference-banner-8-toast-buttons-6-dismissible-variants-french-labels-targeted-tests-pass/);
  assert.ok(route.additional_source_references?.includes("TEMPLATE/gull/html/src/sweet.alerts.html"));
});

test("accordion screen preserves Gull's exclusive panels, initial selection, and Example/Code tabs", async () => {
  const component = await readFile(path.join(root, "components/ui-kit/AccordionsPage.jsx"), "utf8");
  const layouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];

  for (const layout of layouts) {
    const directory = `TEMPLATE/gull/${layout}/src/app/views/ui-kits/accordions`;
    const html = await readFile(path.join(projectRoot, `${directory}/accordions.component.html`), "utf8");
    const logic = await readFile(path.join(projectRoot, `${directory}/accordions.component.ts`), "utf8");
    assert.match(html, /ngb-tab title="Example"/);
    assert.match(html, /ngb-tab title="Code"/);
    assert.match(html, /closeOthers\]="true"/);
    assert.match(html, /activeIds="ngb-panel-0"/);
    assert.match(html, /ngb-panel title="Accordion"/);
    assert.match(html, /Fancy<\/b> title/);
    assert.match(html, /ngb-panel title="Simple"/);
    assert.match(logic, /code = `[\s\S]*<ngb-panel title="Disabled" \[disabled\]="true"/);
  }

  assert.match(component, /role="tablist"/);
  assert.ok(component.includes('label: "Exemple"'));
  assert.ok(component.includes('label: "Code"'));
  assert.ok(component.includes('title: "Accordéon"'));
  assert.ok(component.includes('title: "Titre enrichi"'));
  assert.doesNotMatch(component, /label: "Example"|title: "Fancy title"|>Accordion<|<strong>Fancy<\/strong>/);
  assert.match(component, /aria-selected=\{selected\}/);
  assert.match(component, /onKeyDown=\{\(event\) => handleTabKeyDown\(event, index\)\}/);
  assert.match(component, /useState\("accordion"\)/);
  assert.match(component, /setOpenId\(expanded \? null : panel\.id\)/);
  assert.match(component, /aria-expanded=\{expanded\}/);
  assert.match(component, /handleAccordionKeyDown/);
  assert.match(component, /snippet Angular embarqué[\s\S]*incohérent avec sa vue active/i);

  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const route = matrix.routes.find((item) => item.source_route === "/uikits/accordions");
  assert.ok(route);
  assert.match(route.validation, /exclusive-panels-tabs-code-keyboard-protected-production-browser-authenticated-click-keyboard-6-widths-no-overflow-pass/);
});

test("alert and accordion routes remain behind the protected server layout", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});

test("global focus indicator remains a fallback for component-specific focus colors", async () => {
  const styles = await readFile(path.join(root, "app/globals.css"), "utf8");
  const alertsComponent = await readFile(path.join(root, "components/ui-kit/AlertsPage.jsx"), "utf8");

  assert.match(styles, /:where\(:focus-visible\)\s*\{\s*outline:\s*3px solid/);
  assert.match(alertsComponent, /focus-visible:outline-violet-700/);
});
