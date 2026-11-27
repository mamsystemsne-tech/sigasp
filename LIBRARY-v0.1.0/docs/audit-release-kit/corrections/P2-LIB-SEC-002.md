# Correction — LIB-SEC-002 / HTTP security headers

- Date UTC : 2026-11-19T19:39:17Z
- Finding : `LIB-SEC-002`
- Prior status : `open`
- Current status : `PARTIAL`
- Baseline SHA : `2978373531a605e85e6c0cab87456208dc63ac47`
- HEAD de référence au contrôle : `78af392f16464078d66d5c998ac72053eb041fac`
- Current branch : `main`

## Correction

`apps/web/next.config.mjs` now configures these global response headers:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`

The focused test in `apps/web/security-headers.test.mjs` verifies all four values.

## Verification

- `node --test security-headers.test.mjs`: PASS.
- `npm test`: 233 tests passed, 0 failed, 0 skipped.
- `npm run lint`: PASS.
- `npm run build`: PASS; 117 routes/pages generated.
- A local production server returned HTTP 200 for `GET /login` with all four expected headers. The server was stopped after the smoke test; port 3000 was confirmed clear.

## Remaining work

This finding remains open and partial. CSP compatibility has not been assessed, and HSTS has not been enabled without proof of the HTTPS deployment. No external deployment or domain was tested. Do not treat the local smoke test as production evidence.

## Rollback and risk

Framing is denied globally by decision ADR-010. Revisit this only if a future documented integration requires embedding. CSP and HSTS remain separate rollout items.
