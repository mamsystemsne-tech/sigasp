# Findings & Corrections V036

## F-001 — CI / scripts API
**Sévérité : HIGH**

La CI appelait `npm run migrate` et `npm run seed` alors que les scripts
n'étaient pas définis dans `apps/api/package.json`.

### Correction
Ajout des scripts Knex et d'un `knexfile.js`.

## F-002 — Qualification dynamique non prouvée
**Sévérité : HIGH**

Les documents V034/V035 décrivent les tests mais l'archive seule ne contient
pas de preuve d'exécution réelle.

### Action
Maintien du statut NOT-RUN pour les tests dynamiques.

## F-003 — Production Ready non démontré
**Sévérité : HIGH**

Aucune preuve d'exécution PostgreSQL, AT01–AT12 ou restauration n'est présente.

### Action
Statut V036 : RELEASE CANDIDATE — CONDITIONAL.
