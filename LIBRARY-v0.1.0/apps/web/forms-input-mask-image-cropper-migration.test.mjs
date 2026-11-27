import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { formatDigits, getMaskedCaretPosition } from "./lib/forms/input-masks.js";
import { drawCropPreview, getCropFrameSize, getCropPositionAfterDrag, getCropPreviewTransform, getCropTransform } from "./lib/forms/image-crop.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

for (const [route, sourcePath, componentPath] of [
  ["input-mask", "TEMPLATE/apps/web/app/forms/input-mask/page.jsx", "components/forms/InputMaskPage.jsx"],
  ["img-cropper", "TEMPLATE/apps/web/app/forms/img-cropper/page.jsx", "components/forms/ImageCropperPage.jsx"],
]) {
  test(`${route} follows its Gull source and uses local-only controls`, async () => {
    const source = await readFile(path.join(projectRoot, sourcePath), "utf8");
    const page = await readFile(path.join(root, `app/(protected)/forms/${route}/page.js`), "utf8");
    const component = await readFile(path.join(root, componentPath), "utf8");
    const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
    const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
    const entry = matrix.routes.find((item) => item.source_route === `/forms/${route}`);

    assert.ok(entry, `missing ${route} route matrix entry`);
    assert.match(source, route === "input-mask" ? /Input mask|formatPhone/ : /Image cropper|createObjectURL/);
    assert.match(page, /Route\s*\(\)/);
    assert.match(shell, new RegExp(`href: \"/forms/${route}\"`));

    if (route === "input-mask") {
      const layouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];
      const [largeTemplate, compactTemplate] = await Promise.all(layouts.map((layout) => readFile(
        path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/forms/input-mask/input-mask.component.html`),
        "utf8",
      )));
      const [largeController, compactController] = await Promise.all(layouts.map((layout) => readFile(
        path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/forms/input-mask/input-mask.component.ts`),
        "utf8",
      )));

      assert.equal(largeTemplate, compactTemplate, "Angular input-mask templates should match across editions");
      assert.equal(largeController, compactController, "Angular input-mask controllers should match across editions");
      for (const marker of ["ISBN 1", "ISBN 2", "ISBN 3", "Phone", "Master card", "mm/dd/yyyy"]) {
        assert.ok(largeTemplate.includes(marker), `missing Angular Gull input-mask marker: ${marker}`);
      }
      for (const marker of ["ISBN 1", "ISBN 2", "ISBN 3", "Téléphone (format Gull)", "Date (MM/JJ/AAAA)", "Masques de saisie"]) {
        assert.ok(component.includes(marker), `missing migrated Gull mask: ${marker}`);
      }
      assert.match(component, /formatPattern/);
      assert.match(component, /getMaskedCaretPosition/);
      assert.match(component, /aucune donnée n’est envoyée/i);
      assert.match(component, /carte bancaire.*volontairement omis/i);
      assert.doesNotMatch(component, /console\.log|fetch\(|FormData|XMLHttpRequest/);

      assert.match(entry.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/forms\/input-mask\/input-mask\.component\.html/);
      assert.match(entry.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/forms\/input-mask\/input-mask\.component\.html/);
      assert.match(entry.source_reference, /TEMPLATE\/apps\/web\/app\/forms\/input-mask\/page\.jsx/);
    } else {
      const layouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];
      const [largeTemplate, compactTemplate] = await Promise.all(layouts.map((layout) => readFile(
        path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/forms/img-cropper/img-cropper.component.html`),
        "utf8",
      )));
      const [largeController, compactController] = await Promise.all(layouts.map((layout) => readFile(
        path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/forms/img-cropper/img-cropper.component.ts`),
        "utf8",
      )));

      assert.equal(largeTemplate, compactTemplate, "Angular image-cropper templates should match across editions");
      assert.equal(largeController, compactController, "Angular image-cropper controllers should match across editions");
      for (const marker of ["NGX Image Cropper", "Launch Cropper", "Upload & Crop", "Save"]) {
        assert.ok(largeTemplate.includes(marker), `missing Angular Gull cropper marker: ${marker}`);
      }
      assert.match(largeController, /ngx-img-cropper/);
      assert.match(largeController, /NgbModal/);
      assert.match(component, /URL\.createObjectURL/);
      assert.match(component, /URL\.revokeObjectURL/);
      assert.match(component, /Choisissez une image/);
      assert.match(component, /Sélectionnez un fichier image/);
      assert.match(component, /Réinitialiser le cadrage/);
      assert.match(component, /Effacer l’image/);
      assert.match(component, /disabled=\{!file\}/);
      assert.match(component, /l’image ne quitte pas votre navigateur/);
      assert.match(component, /canvas\.toBlob/);
      assert.match(component, /croppedBlob/);
      assert.match(component, /100 × 100 pixels/);
      assert.match(component, /download="library-crop\.png"/);
      assert.match(component, /id="crop-position-x"/);
      assert.match(component, /id="crop-position-y"/);
      assert.match(component, /ref=\{previewCanvasRef\}/);
      assert.match(component, /onPointerDown=\{handlePointerDown\}/);
      assert.match(component, /onPointerMove=\{handlePointerMove\}/);
      assert.match(component, /setPointerCapture/);
      assert.match(component, /Faites glisser l’image pour la déplacer/);
      assert.match(component, /id="crop-frame-size"/);
      assert.match(component, /handleFrameResizeKeyDown/);
      assert.match(component, /drawCropPreview/);
      assert.match(component, /cropSize \/ 100/);
      assert.match(entry.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/forms\/img-cropper\/img-cropper\.component\.html/);
      assert.match(entry.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/forms\/img-cropper\/img-cropper\.component\.ts/);
      assert.match(entry.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/forms\/img-cropper\/img-cropper\.component\.html/);
      assert.match(entry.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/forms\/img-cropper\/img-cropper\.component\.ts/);
      assert.match(entry.source_reference, /TEMPLATE\/apps\/web\/app\/forms\/img-cropper\/page\.jsx/);
    }

    assert.equal(entry.target_reference, `apps/web/app/(protected)/forms/${route}/page.js`);
    assert.match(entry.status, /migrated/);
    if (route === "input-mask") {
      assert.match(entry.validation, /gull-angular-source-parity-isbn-phone-date-card-omitted-local-only/);
      assert.match(entry.validation, /calendar-date-validation-intentionally-out-of-scope/);
      assert.match(entry.validation, /authenticated-isbn-phone-date-formatting-responsive-6-widths-no-overflow-pass/);
    } else {
      assert.match(entry.validation, /angular-source-pair-parity-ngx-cropper-local-image-zoom-rotation-position/);
      assert.match(entry.validation, /targeted-7-full-131-lint-authenticated-browser-responsive-6-widths-no-overflow-pass/);
      assert.match(entry.validation, /local-square-crop-100x100-png-pointer-drag-position-controls-no-upload/);
      assert.match(entry.validation, /pointer-drag-position-controls/);
      assert.match(entry.validation, /resizable-crop-frame-pointer-keyboard-preview-overlay-export-100x100-targeted-8-full-134-lint-authenticated-browser-responsive-6-widths-no-overflow-pass/);
    }
  });
}

test("form input routes rely on the protected server layout", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\(\"\/login\?reason=unauthenticated\"\)/);
});

test("masked inputs preserve digit grouping and caret position when editing in the middle", () => {
  assert.equal(formatDigits("0123456789", [2, 3, 2, 3], " "), "01 234 56 789");
  assert.equal(formatDigits("31/02/2025", [2, 2, 4], "/"), "31/02/2025");
  assert.equal(formatDigits("12abc345", [2, 2, 4], "/"), "12/34/5");
  assert.equal(getMaskedCaretPosition("01 234 56 789", 4), 5);
  assert.equal(getMaskedCaretPosition("31/02/2025", 2), 2);
  assert.equal(getMaskedCaretPosition("01 23", 0), 0);
});

test("source mask patterns preserve Gull separators without validating business values", async () => {
  const { formatPattern } = await import("./lib/forms/input-masks.js");
  const isbnPattern = [/\d/, /\d/, /\d/, "-", /\d/, /\d/, "-", /\d/, /\d/, /\d/, "-", /\d/, /\d/, /\d/, /\d/, "-", /\d/];
  const phonePattern = ["(", /[1-9]/, /\d/, /\d/, ")", " ", /\d/, /\d/, /\d/, "-", /\d/, /\d/, /\d/, /\d/];
  const datePattern = [/\d/, /\d/, "/", /\d/, /\d/, "/", /\d/, /\d/, /\d/, /\d/];

  assert.equal(formatPattern("1234567890123", isbnPattern), "123-45-678-9012-3");
  assert.equal(formatPattern("3233234324", phonePattern), "(323) 323-4324");
  assert.equal(formatPattern("31132025", datePattern), "31/13/2025");
  assert.equal(formatPattern("0123456789", phonePattern), "(123) 456-789");
});

test("crop preview dragging follows output bounds and keeps inaccessible axes fixed", () => {
  const horizontal = getCropTransform(1600, 800, 320, 100, 0, 50, 50);
  const vertical = getCropTransform(1600, 800, 320, 100, 90, 50, 50);

  assert.equal(getCropPositionAfterDrag(50, 160, horizontal.horizontalRange), 100);
  assert.equal(getCropPositionAfterDrag(50, -160, horizontal.horizontalRange), 0);
  assert.equal(getCropPositionAfterDrag(50, 25, horizontal.verticalRange), 50);
  assert.equal(getCropPositionAfterDrag(50, 160, vertical.verticalRange), 100);
  assert.equal(getCropPositionAfterDrag(5, -320, horizontal.horizontalRange), 0);
});

test("resizing the crop frame changes preview and exported crop bounds", () => {
  const fullPreview = getCropPreviewTransform(400, 200, 320, 100, 0, 50, 50, 1);
  const halfPreview = getCropPreviewTransform(400, 200, 320, 100, 0, 50, 50, 0.5);
  const fullCrop = getCropTransform(400, 200, 100, 100, 0, 50, 50);
  const halfCrop = getCropTransform(400, 200, 100, 100, 0, 50, 50, 0.5);

  assert.equal(getCropFrameSize(320, 50), 160);
  assert.equal(fullPreview.horizontalRange, 160);
  assert.equal(halfPreview.horizontalRange, 240);
  assert.equal(halfCrop.scale, fullCrop.scale * 2);
  assert.equal(halfCrop.horizontalRange, 150);

  const drawn = [];
  const context = {
    clearRect() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    drawImage() {},
    fillRect(...args) { drawn.push(["fill", ...args]); },
    strokeRect(...args) { drawn.push(["stroke", ...args]); },
  };
  const preview = drawCropPreview(context, { naturalWidth: 400, naturalHeight: 200 }, 320, 50, 100, 0, 50, 50);

  assert.equal(preview.frameSize, 160);
  assert.ok(drawn.some((call) => call[0] === "stroke" && call.slice(1).every((value) => value === 80 || value === 160)));
});

test("route matrix summary matches its route statuses", async () => {
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const completed = matrix.routes.filter((route) => !route.status.startsWith("in-progress") && route.status !== "ui-structure-migrated-validation-pending").length;
  const inProgress = matrix.routes.filter((route) => route.status.startsWith("in-progress")).length;
  const pending = matrix.routes.filter((route) => route.status === "ui-structure-migrated-validation-pending").length;

  assert.equal(matrix.source_route_count, matrix.routes.length);
  assert.equal(matrix.completed_in_new_target, completed);
  assert.equal(matrix.in_progress_in_new_target, inProgress);
  assert.equal(matrix.pending, pending);
});
