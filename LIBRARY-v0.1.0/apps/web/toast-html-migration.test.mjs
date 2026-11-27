import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(root, "../..");

test("Bootstrap toast and Toastr references have distinct protected local-only screens", async () => {
  const matrix = JSON.parse(await readFile(path.join(project, "docs/migration/route-matrix.json"), "utf8"));
  const component = await readFile(path.join(root, "components/uikit/ToastShowcase.jsx"), "utf8");
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(component, /setInterval|setTimeout/);
  assert.match(component, /sticky/);
  assert.match(component, /progress/);
  assert.match(component, /positions/);
  assert.match(component, /toast-fade-out/);
  assert.match(component, /dismiss\(animatedToastId, \{ animate: true \}\)/);
  assert.match(component, /Retirer sans animation/);
  assert.match(component, /Effacer avec animation/);
  assert.match(component, /aucun message n’est envoyé à un service externe/);
  for (const [route, source, target, variant] of [
    ["/uikits/bootstrap-toast", "bootstrap.toast.html", "uikits/bootstrap-toast/page.js", "bootstrap"],
    ["/uikits/toastr", "toastr.html", "uikits/toastr/page.js", "toastr"],
  ]) {
    const row = matrix.routes.find((item) => item.source_route === route);
    const html = await readFile(path.join(project, "TEMPLATE/gull/html/src", source), "utf8");
    const page = await readFile(path.join(root, "app/(protected)", target), "utf8");
    assert.match(html, /<h1>/);
    if (variant === "toastr") {
      assert.match(html, /toast-show-remove/);
      assert.match(html, /toast-remove/);
      assert.match(html, /toast-show-clear/);
      assert.match(html, /toast-clear/);
    }
    assert.match(page, new RegExp(`variant="${variant}"`));
    assert.equal(row.source_reference, `TEMPLATE/gull/html/src/${source}`);
    assert.equal(row.target_reference, `apps/web/app/(protected)/${target}`);
    assert.equal(row.status, "ui-structure-migrated-validation-pending");
  }
});
