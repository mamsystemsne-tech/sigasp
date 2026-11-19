# Dashboard V2/V3/V4 data audit

**Status: PASS (live authenticated PostgreSQL validation, 2026-09-04)**

## API flow

All three dashboard routes are loaded by `DashboardPage` through `apiClient`, then served by the NestJS dashboard controller and repository:

`Next.js → /api/dashboard/vN → DashboardController → DashboardRepository → Knex → PostgreSQL`

| Version | Endpoint | Business data source | UI-only configuration |
| --- | --- | --- | --- |
| V2 | `GET /api/dashboard/v2` | invoices, products, contacts, messages and events | chart labels, icons and card labels |
| V3 | `GET /api/dashboard/v3` | summary, products, contacts and network counts | visual card order, colors and icon glyphs |
| V4 | `GET /api/dashboard/v4` | invoice totals, monthly sales, products, contacts and unread-message count | layout, labels and chart styling |

V3 contact cards and product cards no longer contain runtime business records. V4 activity metric values and the monthly chart are now supplied by the endpoint response.

## Verification required

The endpoint and full PostgreSQL flow must be run against a live database before this task can be marked PASS. See `DATABASE-VALIDATION.md` and `RUNTIME-VALIDATION.md` for executed-command evidence.

## Live evidence

- `POST http://127.0.0.1:3001/api/auth/login`: `201`, token returned.
- `GET /api/dashboard/v2`: `200`, invoice total `2840`, 12 monthly buckets, 3 products.
- `GET /api/dashboard/v3`: `200`, invoice total `2840`, 3 products.
- `GET /api/dashboard/v4`: `200`, invoice total `2840`, 12 monthly buckets, 3 products.
