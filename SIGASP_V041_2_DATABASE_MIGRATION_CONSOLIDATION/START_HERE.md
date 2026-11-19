# SIGASP — START HERE

## V041.10 — Organisation

Les analyses et versions historiques 00–40 sont désormais regroupées dans :

`archive/analysis/00-40/`

Le socle courant ne doit pas être pollué par les anciens dossiers d'analyse/version.

## V042 — Étape Active

V042 est la phase **EXECUTION & EVIDENCE**.

Ordre recommandé :

1. Lire `RELEASE_STATUS.md`;
2. Lire `docs/v041.9/FINAL_RELEASE_GATE.json`;
3. Lire `docs/v042/V042_EXECUTION_EVIDENCE.md`;
4. Exécuter `docs/v042/V042_RUNBOOK.md`;
5. Collecter les preuves dans `reports/v042/`;
6. Ne déclarer PASS que sur preuve réelle.

## Documents de Référence

- Architecture/analyse 00–40 : `archive/analysis/00-40/`
- Contrat API : `docs/v041.3/`
- Validation PostgreSQL : `docs/v041.4/`
- SYSCOHADA/DB : `docs/v041.5/`
- Services métier : `docs/v041.6/`
- AT01–AT12 : `docs/v041.7/`
- E2E/sécurité/frontend : `docs/v041.8/`
- Release gate : `docs/v041.9/`
- Exécution/preuves : `docs/v042/`

## Règle d'Or

**Pas de PASS sans preuve d'exécution.**

## V042.1 — Runtime Validation

Après lecture de V042, commencer par :
`docs/v042/V042_1_COMMANDS.md`

Puis :
`node scripts/v042/runtime-preflight.mjs`

et poursuivre avec la validation PostgreSQL/API. Conserver toutes les preuves sous
`reports/v042/`.

## V042.2 — PostgreSQL Runtime & SYSCOHADA

Après V042.1, exécuter :

```bash
node scripts/v042/postgres-runtime-check.mjs
node scripts/v042/syscohada-integrity-check.mjs
```

Consulter ensuite les preuves sous `reports/v042/`.

## V042.3 — API Runtime & Contract

Après V042.2, lancer :

```bash
node scripts/v042/api-contract-static-check.mjs
node scripts/v042/api-runtime-check.mjs
```

Puis poursuivre avec les contrôles d'authentification/RBAC et E2E.

## V042.4 — AT01–AT12

Après validation PostgreSQL/API, initialiser la campagne :

```bash
node scripts/v042/at-campaign-runner.mjs
```

Puis suivre `tests/v042/V042_4_RUNBOOK.md`.
