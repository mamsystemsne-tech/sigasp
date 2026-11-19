# V041.3 — API / Repository / Frontend Contract Alignment

## Objective
Eliminate the principal contract mismatches identified in the V041/V041.1 global audit.

### Canonical runtime contract
- API: `http://localhost:8000`
- Web: `http://localhost:3000`
- PostgreSQL: `5432`
- API prefix: `/api/v1`
- Liveness: `/health/live`
- Readiness: `/health/ready`

## Alignment rules
1. The frontend uses one API client only.
2. The API base URL is configurable through `NEXT_PUBLIC_API_BASE_URL`.
3. No frontend page should construct ad-hoc API URLs.
4. Route names are registered centrally.
5. Authentication calls are explicitly separated from business-domain calls.
6. Repository/service code must not assume column names that are absent from the canonical SQL.
7. Dynamic DB equivalence remains a V041.4/live-validation responsibility.

## V041.3 scope
- central route registry
- canonical API client helpers
- contract validation script
- frontend adapter helpers
- release documentation

## Not claimed
This phase does **not** claim that all business endpoints are already implemented or that PostgreSQL execution has passed. Those require V041.4/V041.5 dynamic validation.
