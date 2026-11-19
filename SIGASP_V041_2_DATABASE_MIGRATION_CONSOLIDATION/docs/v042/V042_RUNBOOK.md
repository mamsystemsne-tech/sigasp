# V042 — RUNBOOK D'EXÉCUTION

## Préconditions

- Docker/Compose disponible.
- PostgreSQL disponible.
- Node/npm disponibles.
- Variables d'environnement configurées hors dépôt.
- Aucun secret ne doit être commité.

## Séquence

```bash
npm ci
docker compose up -d postgres
npm run db:audit
node scripts/db-live-validation.mjs
node scripts/v042/run-campaign.mjs
```

Puis, si l'API est disponible :

```bash
npm run test
npm run test:e2e
```

## Collecte

La campagne écrit ses résultats sous `reports/v042/`.

## Interprétation

Une exécution partielle reste partielle. Le rapport final doit distinguer explicitement
PASS, FAIL, BLOCKED et NOT_EXECUTED.

## Nettoyage

```bash
docker compose down
```

La destruction des volumes n'est autorisée que pour une campagne isolée et explicitement
identifiée comme telle.
