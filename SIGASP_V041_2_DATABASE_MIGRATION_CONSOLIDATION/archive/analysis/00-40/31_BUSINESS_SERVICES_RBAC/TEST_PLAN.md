# Plan de tests V031

## Auth
- login valide
- mot de passe invalide
- utilisateur inactif
- token absent
- token invalide

## RBAC
- permission présente
- permission absente
- refus par défaut

## Persistence
- migrations
- seeds
- CRUD
- rollback transactionnel

## Métier
- demande d'achat
- mouvement de stock
- tâche workflow
- événement comptable

## Régression
AT01–AT12 + rollback/concurrence/offline.
