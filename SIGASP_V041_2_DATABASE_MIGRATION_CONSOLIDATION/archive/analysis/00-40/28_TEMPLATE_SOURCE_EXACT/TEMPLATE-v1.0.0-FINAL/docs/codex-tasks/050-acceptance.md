# TASK-050 — Acceptance finale TEMPLATE

## Prompt Codex

Effectue l'acceptation finale.

### Fonctionnel
- routes principales
- navigation
- Sidebar Large
- dashboards
- forms
- modules métier
- API
- DB

### Fidélité
- identité Gull
- assets
- layouts
- interactions

### Technique
- Next.js
- React
- Tailwind
- MUI
- NestJS
- Knex
- PostgreSQL-ready

### Qualité
- responsive
- WCAG 2.2 AA
- unit tests
- integration tests
- E2E
- lint
- build

### Sécurité
- aucun secret
- auth réelle
- authorization
- validation backend
- SQL sécurisé
- erreurs contrôlées

### Validation finale
```bash
git status --short
git diff --check
npm run lint
npm run test
npm run build
npx playwright test
```

### Acceptance
Ne déclare `PASS` que si les critères vérifiables sont satisfaits. Liste précisément les BLOCKED/PARTIAL restants.
