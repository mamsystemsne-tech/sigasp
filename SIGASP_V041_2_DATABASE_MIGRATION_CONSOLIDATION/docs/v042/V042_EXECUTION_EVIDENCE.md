# V042 — EXECUTION & EVIDENCE

## Objet

V042 transforme les gates V041.x en une campagne d'exécution et de collecte de preuves.
La règle est stricte : aucune validation dynamique ne doit être déclarée PASS sans
preuve générée par l'environnement d'exécution.

## Périmètre

1. PostgreSQL disponible et joignable.
2. Migrations canoniques exécutées.
3. Référentiels SYSCOHADA révisé contrôlés.
4. API démarrée et health/readiness validés.
5. Transactions métier : DA → approbation → PO → réception → stock.
6. Valorisation : FIFO / FEFO / CUMP.
7. Comptabilité et traçabilité/audit.
8. AT01–AT12.
9. E2E navigateur et RBAC.
10. Rollback, concurrence et offline/retry.
11. Rapport de preuves PASS / FAIL / BLOCKED.

## Règle de décision

- **PASS** : preuve reproductible présente.
- **FAIL** : test exécuté et résultat non conforme.
- **BLOCKED** : exécution impossible pour une dépendance manquante ou indisponible.
- **NOT_EXECUTED** : test prévu mais pas encore lancé.

V042 ne convertit jamais un BLOCKED ou NOT_EXECUTED en PASS.

## Preuves attendues

```text
reports/v042/
├── environment.json
├── db-validation.json
├── api-health.json
├── at01-at12.json
├── e2e.json
├── security-rbac.json
├── accounting-syscohada.json
├── concurrency-rollback-offline.json
└── FINAL_EVIDENCE_REPORT.md
```

Les sorties réelles sont produites uniquement après exécution des commandes de la campagne.
