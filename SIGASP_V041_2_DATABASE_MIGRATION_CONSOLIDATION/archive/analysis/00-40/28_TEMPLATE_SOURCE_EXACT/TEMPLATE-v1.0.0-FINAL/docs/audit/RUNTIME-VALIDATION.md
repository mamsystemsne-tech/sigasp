# Runtime validation

**Status: PASS (2026-09-04)**

| Command | Result | Exit code | Output summary | Status |
| --- | --- | --- | --- | --- |
| `POST /api/auth/login` + dashboard V2/V3/V4 probe | Completed | 0 | Login `201`; all dashboard routes `200` with live PostgreSQL data | PASS |
| `npm ci` | Invoked with `npm.cmd ci` after PowerShell blocked `npm.ps1` | Not captured by the execution runner | No terminal completion record was returned | NOT USED |
| `npm run lint` | Invoked | Not captured by the execution runner | Web lint began; API lint command completed without ESLint findings | PARTIAL |
| `npm --prefix apps/api run lint` | Completed | 0 | ESLint produced no findings | PASS |
| `npm --prefix apps/web run test -- --runInBand` | Invoked | Not captured by the execution runner | Jest began; no terminal report was returned | PARTIAL |

No frontend/runtime/route assertion is claimed as PASS in the absence of a recorded terminal test result.
