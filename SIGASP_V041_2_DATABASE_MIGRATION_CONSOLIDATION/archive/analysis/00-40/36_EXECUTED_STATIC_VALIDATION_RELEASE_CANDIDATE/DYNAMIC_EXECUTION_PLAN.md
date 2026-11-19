# Plan d'exécution dynamique

## Phase 1 — Installation
1. Node.js 20
2. npm ci à la racine monorepo
3. vérifier workspaces

## Phase 2 — PostgreSQL
1. démarrer PostgreSQL 16
2. définir DATABASE_URL
3. npm run migrate
4. npm run seed

## Phase 3 — API
1. npm run build
2. npm test
3. démarrer API
4. /health/live
5. /health/ready

## Phase 4 — Qualification
Exécuter AT01 à AT12.

## Phase 5 — Résilience
- rollback
- concurrence
- restart
- erreur réseau

## Phase 6 — Plateformes
- Web
- Electron
- Mobile
