# Migration audit → implementation

## Source

`Gull-layout-sidebar-large.zip` + `assets.zip`

## Cible

Next.js + React/JSX + Tailwind + Material Design + NestJS + Knex.

## Principes

1. Le layout sidebar-large devient la structure maître.
2. Les pages Angular deviennent des routes App Router.
3. Les styles globaux Gull deviennent des tokens Tailwind/CSS.
4. Bootstrap n'est pas conservé comme dépendance runtime.
5. Les scripts legacy de `assets.zip` ne sont pas injectés dans Next.js.
6. Les interactions deviennent des composants React.
7. Les données de démonstration quittent `angular-in-memory-web-api` et passent par l'API NestJS.
8. Les endpoints sont typés côté API et validés avant accès Knex.
9. L'authentification de démonstration Angular est supprimée.
10. Les deux layouts Gull peuvent être ajoutés plus tard via une configuration unique.

## Correspondance principale

| Gull Angular | Next.js |
|---|---|
| AdminLayoutSidebarLargeComponent | `components/layout/AppShell.jsx` |
| navigation.service.ts | `lib/navigation.js` |
| Dashboard modules | `app/dashboard/*` |
| UI Kits | `app/uikits/*` |
| Forms | `app/forms/*` |
| Invoice | `app/invoice/*` |
| Inbox | `app/inbox/*` |
| Calendar | `app/calendar/*` |
| Chat | `app/chat/*` |
| Data tables | `app/tables/*` |
| User profile | `app/pages/profile/*` |
| Sessions | `app/sessions/*` |

The API-backed dashboard, invoice, inbox, calendar and chat screens live in
`apps/web/features/`. Their former `*View` / `DashboardOverview` modules were
removed during release cleanup; the official routes compose these feature
screens directly.

## Compatibilité visuelle

Les assets originaux sont conservés dans `public/gull-assets`. Le nouveau système CSS ne dépend pas des scripts jQuery/Bootstrap du thème historique.
