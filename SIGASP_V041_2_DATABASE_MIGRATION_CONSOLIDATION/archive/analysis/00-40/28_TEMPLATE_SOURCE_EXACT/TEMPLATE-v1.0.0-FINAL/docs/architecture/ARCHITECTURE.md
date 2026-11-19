# Architecture finale — TEMPLATE

## 1. Vue d'ensemble

```text
TEMPLATE
├── apps/
│   ├── web/                 # Next.js + React/JSX
│   └── api/                 # NestJS + Knex
├── packages/                # configurations et packages partagés
├── docs/                    # architecture, migration, contrats, tâches
├── scripts/                 # automatisation contrôlée
├── AGENT.md                 # règles projet
├── AGENTS.md                # contrat Codex
└── .github/
    └── copilot-instructions.md
```

## 2. Frontend

```text
Next.js App Router
        ↓
App Shell
        ↓
Sidebar / Topbar
        ↓
Feature routes
        ↓
Reusable UI primitives
        ↓
Services API
```

### Responsabilités

- `app/` : routes et composition des pages.
- `components/layout/` : shell global.
- `components/ui/` : primitives réutilisables.
- `features/` : feature screens backed by the TEMPLATE API.
- `lib/` : utilitaires et navigation.
- `services/` : communication API à introduire/centraliser.
- `public/gull-assets/` : assets de référence migrés.

## 3. Backend

```text
HTTP
 ↓
Controller
 ↓
Service
 ↓
Repository
 ↓
Knex
 ↓
PostgreSQL
```

Le backend est responsable de l'authentification, de l'autorisation, de la validation et de l'intégrité métier.

## 4. Design system

```text
Tailwind tokens
     +
MUI theme
     ↓
UI primitives
     ↓
Feature components
     ↓
Pages
```

Les primitives ne doivent pas dépendre d'une page métier.

## 5. Données

Les fixtures et mocks ne sont acceptés que pour tests ou développement explicitement identifié. La production doit utiliser les services API réels.

## 6. Responsive

Breakpoints à valider au minimum : 360, 390, 768, 1024, 1280, 1440, 1920.

La Sidebar Large doit devenir un drawer/overlay mobile accessible sans modifier la sémantique de navigation.

## 7. Accessibilité

Cible : WCAG 2.2 AA. Les éléments interactifs doivent être accessibles au clavier, correctement nommés et avoir des états de focus/erreur explicites.

## 8. Tests

```text
Unit
  ↓
Integration
  ↓
E2E Playwright
  ↓
Build / lint
  ↓
Acceptance
```
