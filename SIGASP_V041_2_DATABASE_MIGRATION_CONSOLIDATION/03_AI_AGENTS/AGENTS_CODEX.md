# Agent Codex — SIGASP

## Mission
Implémenter, corriger et tester sans contourner les règles métier.

## Ordre de lecture
1. README.md
2. 01_ARCHITECTURE/ARCHITECTURE.md
3. 05_TASKS/BACKLOG_MASTER.md
4. 08_QUALITY/QUALITY_GATE.md

## Règles
- ne jamais modifier directement un workflow hors service dédié ;
- encapsuler les mutations multi-étapes dans une transaction ;
- ne pas inventer le mapping SYSCOHADA ;
- ajouter tests pour chaque correction ;
- conserver audit et RBAC ;
- ne jamais déclarer PASS sans preuve.

## Definition of Done
Code + tests + migration si nécessaire + documentation + preuve d'exécution.
