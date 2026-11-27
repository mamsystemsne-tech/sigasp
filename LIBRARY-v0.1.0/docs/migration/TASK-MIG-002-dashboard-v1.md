# TASK-MIG-002 — Gull HTML Dashboard V1

## Source of truth
- `TEMPLATE/gull/html/src/dashboard.v1.html`
- Theme: `TEMPLATE/gull/html/src/assets/styles/css/themes/lite-purple.min.css`
- Screenshot reference: `TEMPLATE/gull/html/src/assets/images/screenshots/dashboard.v1.png`

The Angular version and previous Next.js migration are secondary references only. The HTML source above governs content hierarchy and visual structure for this route.

## Target implementation
- `apps/web/app/(protected)/dashboard/v1/page.js`
- `apps/web/components/layout/AppShell.jsx`
- `apps/web/app/globals.css`
- copied, selected brand asset: `apps/web/public/gull-assets/images/logo.png`
- screenshot reference copy: `docs/migration/screens/gull-dashboard-v1-reference.png`

## Migrated structure
- Version 1 breadcrumb/title
- Four icon-backed KPI cards (live values intentionally blank)
- This Year Sales and Sales by Countries chart panels
- Last Month Sales and Last Week Sales panels
- New Users table shell
- Top Selling Products and Last 20 Day Leads panels
- Large-sidebar shell, header, responsive mobile drawer, Nunito font and Gull Lite Purple palette

## Deliberate differences
- Demo metrics, fake user rows, sample sales charts, fake notifications and product rows from Gull are not shown as real operational data.
- Chart regions use explicit empty states until actual sources are connected.
- Bootstrap/jQuery/Gull JavaScript runtime is not copied into the new Next.js app.

## Validation
- Structural tests verify the route, six principal panel headings, source landmarks and absence of fabricated runtime metrics.
- **PASS** : authenticated browser confirms the four KPI cards, seven content panels, server-protected route, and source hierarchy at 1440 px. Comparison is structural, not pixel-perfect.
- **PASS** : responsive browser measurements at 360, 390, 768, 1024, 1440 and 1920 px show no document overflow. The New Users table may scroll within its own container at narrow card widths.
- Inert “options” buttons were removed from the migrated cards; Gull’s sample dropdown actions are not represented as working controls.
- **PASS** : focused dashboard tests, full web test suite, lint and production build.
- The dashboard remains intentionally disconnected from business data. KPI values, charts, user rows and product/lead data require confirmed data sources and are not simulated.

## Status
`PARTIAL` — UI structure, protection and responsive behavior verified; real data/API integration and pixel-perfect parity remain out of scope.
