# V042.4 — RUNBOOK AT01–AT12

## Préflight

```bash
node scripts/v042/runtime-preflight.mjs
node scripts/v042/postgres-runtime-check.mjs
node scripts/v042/api-runtime-check.mjs
```

## Initialisation de la campagne

```bash
node scripts/v042/at-campaign-runner.mjs
```

## Exécution fonctionnelle

Exécuter les flux dans l'ordre :

1. AT01 créer une DA.
2. AT02 soumettre/approuver selon RBAC.
3. AT03 générer la PO.
4. AT04 enregistrer la réception.
5. AT05 constater le mouvement de stock.
6. AT06 vérifier FIFO/FEFO.
7. AT07 vérifier CUMP.
8. AT08 contrôler l'écriture comptable SYSCOHADA.
9. AT09 vérifier la trace d'audit.
10. AT10 provoquer et vérifier un rollback contrôlé.
11. AT11 tester deux opérations concurrentes.
12. AT12 couper/reprendre la connectivité et vérifier l'idempotence.

Les commandes exactes peuvent dépendre de l'implémentation runtime ; ne pas inventer
une route ou un payload absent du contrat canonique.
