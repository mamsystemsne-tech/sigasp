# V042.3 — API RUNTIME & CONTRACT VALIDATION

## Objectif

Vérifier l'alignement entre le contrat API canonique, l'implémentation backend,
le client frontend et l'environnement runtime.

## Contrôles

1. Base URL canonique : `/api/v1`.
2. API runtime sur le port prévu par la configuration courante.
3. `/api/v1/health`.
4. `/api/v1/health/ready`.
5. Authentification.
6. RBAC ADMIN / PROCUREMENT / WAREHOUSE.
7. routes procurement/inventory/finance/audit.
8. réponses HTTP et contrats JSON.
9. client frontend utilisant la même base URL.
10. absence de routes historiques concurrentes.

## Règle

L'inventaire statique ne constitue pas une preuve runtime.

Une route est `PASS` uniquement si une requête réelle retourne le comportement attendu.
Une indisponibilité du serveur est `BLOCKED`, pas `PASS`.

## Sorties

- `reports/v042/api-route-inventory.json`
- `reports/v042/api-runtime-validation.json`
- `reports/v042/rbac-validation.json`
- `reports/v042/frontend-api-alignment.json`
