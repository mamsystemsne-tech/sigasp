# GitHub Copilot Instructions — TEMPLATE

## Contexte

TEMPLATE est la migration réutilisable de `Gull-layout-sidebar-large` vers Next.js + React/JSX + Tailwind + MUI + NestJS + Knex.

## Priorités

1. Fidélité Gull.
2. Réutilisabilité.
3. Accessibilité WCAG 2.2 AA.
4. Responsive.
5. Sécurité.
6. Testabilité.
7. Maintenabilité.

## Frontend

- Utiliser l'App Router.
- Préférer Server Components lorsque l'interactivité ne nécessite pas de client.
- Utiliser `use client` uniquement lorsque nécessaire.
- Tailwind pour layout/spacing/responsive.
- MUI pour les contrôles complexes et composants Material pertinents.
- Ne pas introduire un nouveau design system sans justification.
- Réutiliser `AppShell`, `Sidebar`, `Topbar` et les primitives UI existantes.

## Backend

Architecture : `Controller → Service → Repository → Knex → PostgreSQL`.

- Valider les entrées côté API.
- Ne jamais faire confiance aux contrôles frontend pour l'autorisation.
- Utiliser des requêtes paramétrées / query builder.
- Ne pas exposer secrets ou données privées inutiles.

## Migration

- Ne pas traduire Angular ligne par ligne.
- Conserver la traçabilité source → cible.
- Ne pas supprimer les assets Gull de référence.
- Ne pas utiliser les scripts legacy comme runtime Next.js.
- Ne pas remplacer silencieusement les données réelles par des mocks.

## Tests

Avant une modification importante, privilégier :

```bash
npm run lint
npm run test
npm run build
npx playwright test
```

Utiliser uniquement les scripts effectivement présents dans `package.json`.

## Sécurité Git

Ne jamais utiliser sans autorisation explicite :

```bash
git reset --hard
git clean -fd
```

## Documentation

Toute décision structurante doit être documentée dans `docs/` et les changements importants doivent rester cohérents avec `AGENTS.md` et les TASK-000 → TASK-050.
