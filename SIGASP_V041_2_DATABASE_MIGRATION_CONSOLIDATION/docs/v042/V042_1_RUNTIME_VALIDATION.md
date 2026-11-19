# V042.1 — RUNTIME VALIDATION

## Objectif

V042.1 prépare et encadre la première exécution réelle de la pile SIGASP :
PostgreSQL → migrations → API → health/readiness → contrôles de schéma.

## Règle

Cette version ne fabrique aucun résultat. Si une dépendance n'est pas disponible,
le résultat est `BLOCKED`.

## Préflight

```bash
node scripts/v042/collect-environment.mjs
npm run db:audit
node scripts/db-live-validation.mjs
```

La validation PostgreSQL nécessite `DATABASE_URL`.

## Résultats

Les preuves sont écrites sous :

`reports/v042/`

Minimum attendu :

- `environment.json`
- `db-validation.json`
- `runtime-preflight.json`

## Critère de sortie

V042.1 ne peut être déclarée PASS que si :
- PostgreSQL est joignable ;
- la validation DB s'exécute ;
- les erreurs sont nulles sur les contrôles bloquants ;
- les preuves sont présentes et horodatées.

Sinon : `FAIL` ou `BLOCKED`.
