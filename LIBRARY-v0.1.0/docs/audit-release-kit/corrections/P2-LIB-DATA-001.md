# Correction — LIB-DATA-001 / précision des montants

- Date UTC : 2026-11-19T19:39:17Z
- Finding : `LIB-DATA-001`
- Statut : `FIXED_PENDING_VERIFICATION`
- Décision : ADR-009
- Baseline audit : `2978373531a605e85e6c0cab87456208dc63ac47`
- HEAD : `78af392f16464078d66d5c998ac72053eb041fac` (branche locale `main`)

## Décision et correction

Les montants saisis (`amount`, `taxAmount`, `unitPrice`) sont limités à deux décimales; les fractions de centime sont rejetées côté serveur plutôt que silencieusement arrondies. Les totaux calculés par ligne conservent l'arrondi au centime en `ROUND_HALF_UP`, puis sont additionnés. Le schéma persistant reste `DECIMAL(12,2)`.

La validation commune est dans `apps/web/lib/invoices/validation.js`. Des cas valides et invalides pour les montants, prix unitaires et taxes sont couverts par `apps/web/invoice-migration.test.mjs`.

## Vérification

- `node --test invoice-migration.test.mjs`: 5 tests passés, 0 échec.
- `npm test`: 234 tests passés, 0 échec, 0 skipped.
- `npm run lint`: PASS; `npm run build`: PASS, 117 routes/pages.
- `npm audit`: 0 vulnérabilité.
- L'intégration PostgreSQL n'a pas été exécutée; la persistance exacte et le contrat HTTP 400 restent à vérifier.

## Limites et rollback

Le template Gull `invoice.html` permet l'impression mais ne fournit pas de règle comptable normative. La règle deux décimales est alignée sur le schéma actuel; une évolution multi-devise ou à précision différente nécessite un nouvel ADR. Aucun changement de schéma ni migration n'est requis.

## Suivi P09 — 2026-11-19

`test:invoice-integration` passe sur la base PostgreSQL isolée après application des migrations; les données de test sont nettoyées. La validation monétaire et la persistance sont donc vérifiées localement. Le statut reste `FIXED_PENDING_VERIFICATION` jusqu'à confirmation CI/checkout propre.
