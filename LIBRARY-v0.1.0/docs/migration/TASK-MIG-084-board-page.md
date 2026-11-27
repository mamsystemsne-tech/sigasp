# MIG-084 — Gull layout3 Board UI Kit

## Mapping and source

- Source: `TEMPLATE/gull/html/src/layout3/board.html`; the route matrix also tracks `layout1`, `layout2`, and `layout4` variants.
- Target: authenticated `/uikits/board` in `apps/web/app/(protected)/uikits/board/page.js`, rendered by `apps/web/components/uikit/BoardPage.jsx`.
- The source renders four columns: `Review`, `Feedback`, `To Do`, and a second `Review`. It fills them with repeated `Privacy.file` demo cards, inert action menus, and Add Task buttons.

## Migration

- Preserved all four column positions, including the source's second Review column.
- Removed fictional cards/counts and inactive action links/buttons. Every column shows a safe empty state until LIBRARY has a board data model and defined operations.
- The `layout3` HTML points at missing `src/dist-assets`; for visual QA only, Playwright injects the existing `src/assets/styles/css/themes/lite-purple.min.css`. No template runtime/style is imported into LIBRARY.

## Validation evidence (2026-11-17)

- `node --test apps/web/layout3-special-pages.test.mjs`: PASS, 2/2 after the four-column assertion update.
- Playwright authenticated Chromium assertion: four columns including the duplicate Review, safe empty states/no fake `Privacy.file`, and main-content bounds plus document overflow at 360, 390, 768, 1024, 1440, and 1920 px; outputs `ok 1`.
- Gull theme injected for source screenshots at 360/1440; target/source captures inspected. This supports review of the layout, not parity of the intentionally removed sample cards or inactive menus.
- Playwright process remained live after `ok 1` and was interrupted; command exit remains PARTIAL.
- `npm.cmd run build`: PASS after the fourth column change; Next generated 117 routes including `/uikits/board`.
- Full `npm.cmd test`: PASS, 232/232; repository `npm.cmd run lint`: PASS; `git diff --check`: PASS (LF/CRLF warnings only).

## Status

`migrated-partial-empty-board-no-data-contract`: screen structure is preserved and responsive, while card movement, editing, column actions, and Add Task remain unavailable without a documented board persistence/authorization contract. Do not present this route as behavior-complete.
