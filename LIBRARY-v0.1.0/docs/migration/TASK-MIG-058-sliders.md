# MIG-058 — sliders Gull

## Mapping and sources

- Main page: `TEMPLATE/gull/html/src/nouislider.html` → authenticated `/uikits/sliders` → `apps/web/components/uikit/SliderShowcase.jsx`.
- Behavior/configuration: `TEMPLATE/gull/html/src/assets/js/nuslider.script.js`.
- Theme/families: `TEMPLATE/gull/html/src/assets/styles/css/themes/lite-purple.css`.
- Matrix also tracks `layout1`, `layout2`, `layout3`, and `layout4` editions of `nouislider.html`; each remains an independent source shell reference.

## Migration changes

- Rebuilt the screen around the six Gull groups: Slider Values, Slider Behaviour, Scale / Pips, Slider Colors, Slider Sizing, and Vertical Sliders.
- Added controlled native range examples for 2 and 4 ordered handles, bounded intervals, step/snap, a piecewise value scale, RTL, eight labeled pip configurations, six double-handle theme color variants, three handle shapes across five sizes, and twenty vertical examples.
- Range values are announced and keyboard-operable; local demo values are not persisted. No noUiSlider or jQuery runtime was added.
- Added custom track/thumb styling with Gull `lite-purple` colors and size values, including the source custom teal and 14/12/8/6/3 px sizing families.
- Clearly labels the source `drag-fixed` and connected-range gestures that a native single range input cannot reproduce. Vertical connected examples and tooltips are represented by separately operable native controls and value labels.

## Validation evidence (2026-11-17)

- `node --test apps/web/slider-html-migration.test.mjs`: PASS, 1/1; checks protected mapping, Gull page/script/theme references, all example families, and absence of legacy runtime imports.
- Full `npm.cmd test`: PASS, 232/232 after the final component and CSS fidelity refinements.
- `npm.cmd --workspace @library/web exec eslint -- components/uikit/SliderShowcase.jsx slider-html-migration.test.mjs tests/e2e/slider-fidelity.spec.js`: PASS.
- `npm.cmd run build`: PASS after the final component/CSS changes; Next generated 117 routes including `/uikits/sliders`.
- Authenticated Chromium Playwright assertions passed for heading/section coverage, ArrowRight value changes, bounded two/four-handle behavior, nonlinear value announcement, all eight scale lists, six color groups, fifteen size examples, twenty vertical controls and ArrowUp behavior, pointer-hover readout, source page rendering/captures, and target no-overflow at 360, 390, 768, 1024, 1440, and 1920 px.
- Source/target captures at 360 and 1440 px were inspected. They show all source families represented in LIBRARY; Gull uses multi-handle connected ranges/pips and LIBRARY uses labeled independent native controls, with the differences called out in the UI.
- The Windows Playwright runner printed `ok 1` but did not terminate. After capturing that live result and reviewing the screenshots, the runner was interrupted; command exit is PARTIAL although test assertions passed. No Docker-dependent server was required for the standalone build or authenticated E2E run.

## Status and remaining visual/interaction gaps

Keep the matrix status `migrated-partial-native-slider-interaction-variants-pending`. The root target is responsive and visually reviewed at two widths, but the source `layout1`–`layout4` shells have not been compared individually. Native controls do not match noUiSlider's connected track, dense visual pips, shared/fixed drag gestures, or tooltip placement. These are documented fidelity gaps rather than certified parity.
