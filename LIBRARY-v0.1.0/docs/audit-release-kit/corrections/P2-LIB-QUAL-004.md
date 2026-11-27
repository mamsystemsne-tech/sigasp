# Correction — LIB-QUAL-004 / advisory Next.js

- Date UTC : 2026-11-19T19:25:47Z
- Finding : `LIB-QUAL-004`
- Prior status : `open`
- Current status : `FIXED_PENDING_VERIFICATION`
- Baseline SHA : `2978373531a605e85e6c0cab87456208dc63ac47`
- Current HEAD : `78af392f16464078d66d5c998ac72053eb041fac`

## Correction

The prior lockfile resolved Next.js 16.4.2, within the affected range 16.2.0–16.4.4. The compatible patch update moved Next.js, `@next/env`, and the matching SWC package to 16.4.6 in `package-lock.json`. `package.json` was not changed. The lockfile update is a current uncommitted worktree change.

## Verification

- `npm audit`: 0 vulnerabilities.
- `npm test`: 233 tests passed, 0 failed, 0 skipped.
- `npm run lint`: PASS.
- `npm run build`: PASS; 117 routes/pages generated.
- The prior production build security block on Next.js 16.4.2 is no longer present on the updated lockfile.

## Remaining verification

The correction is pending confirmation from CI and a reproducible clean checkout. The full historical P05 audit was not rerun.

## Rollback and risk

Do not restore the 16.4.2 lockfile, which reintroduces the known advisory. If the patched build fails elsewhere, resolve against a patched compatible release rather than reverting to the affected version. No database or data migration was involved.
