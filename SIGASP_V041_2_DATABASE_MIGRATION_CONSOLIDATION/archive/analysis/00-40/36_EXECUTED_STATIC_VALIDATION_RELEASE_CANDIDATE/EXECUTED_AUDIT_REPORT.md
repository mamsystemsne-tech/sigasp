# SIGASP V036 — Rapport d'audit exécuté

## Nature de l'audit
Audit **statique réellement exécuté sur l'archive V035 disponible**.

Cet audit ne prétend pas avoir exécuté PostgreSQL, npm install, Jest,
migrations sur une base réelle, AT01–AT12, Electron ou mobile.

## Résultats
- fichiers analysés : 2143
- fichiers JavaScript/JSX détectés : 604
- fichiers JSON analysés : 44
- JSON invalides : 0
- artefacts métier requis manquants : 0

## Cohérence CI
La CI appelait `npm run migrate` et `npm run seed` alors que les scripts
n'étaient pas définis dans l'API.

### Correction V036
Ajout de :
- migrate
- migrate:rollback
- seed
- build
- knexfile.js

## Verdict statique
**CONDITIONALLY CONSISTENT**

La qualification dynamique reste PENDING EXECUTION.
