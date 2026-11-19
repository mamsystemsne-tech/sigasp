# Architecture Backend

## Couches
1. API / Interface
2. Application
3. Domaine
4. Infrastructure

## Modules
- identity
- organization
- reference-data
- procurement
- inventory
- workflow
- finance-accounting
- reporting
- audit
- integration
- offline-sync

## Règles
- aucune logique métier critique dans les contrôleurs ;
- transactions explicites pour les opérations critiques ;
- idempotence pour les synchronisations ;
- audit des mutations ;
- séparation commande / lecture lorsque nécessaire.
