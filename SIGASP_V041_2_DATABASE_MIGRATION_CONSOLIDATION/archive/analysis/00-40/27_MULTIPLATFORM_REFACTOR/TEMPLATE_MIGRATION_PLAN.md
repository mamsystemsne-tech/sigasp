# Migration du TEMPLATE-v1.0.0-FINAL

## Étape 1 — Inventaire obligatoire
- package.json exact
- lockfile
- framework/version
- bibliothèques UI
- icon library
- chart library
- CSS/Tailwind
- routes
- assets
- plugins spécifiques

## Étape 2 — Classification
A. Conserver
B. Remplacer
C. Supprimer
D. Encapsuler

## Étape 3 — Migration
1. layouts → Next.js App Router
2. pages → app routes
3. navigation → SIGASP navigation
4. mocks → @sigasp/api-client
5. composants → packages/ui si réellement partagés
6. auth → fournisseur d'identité
7. permissions → API/RBAC

Aucune dépendance du template ne doit être inventée ou conservée sans audit exact.
