# Changelog

## 2026-07-03

- Extension du SIGASP Design Language frontend avec `Tabs`, `Stepper`, `ModalFrame` et `EnrichedDataTable`.
- Ajout des templates SDL: onglets, stepper, modal et datatable enrichie, en complement des templates liste, formulaire, dashboard, workflow et rapport.
- Mise a jour de la vitrine `DesignSystemShowcasePage` et de la documentation Storybook `SDL.stories.jsx`.
- Ajout des scripts Storybook frontend `storybook` et `build:storybook` avec Storybook 10 compatible Vite 7.
- Stabilisation de la navigation enterprise longue dans `AppShell` avec sidebar scrollable.
- Alignement du contrat `httpClient`: les helpers `http.*` renvoient directement `response.data`.
- Correction du login, du layout protege et de plusieurs vues de detail qui utilisaient encore le contrat Axios brut.
- Validation: `npm --prefix frontend run build`, `npm --prefix frontend run build:storybook`, `npm --prefix frontend run e2e -- rbac.e2e.spec.js`.

## 2026-06-25

- Ajout du socle Event Bus dans `backend/src/core/events`.
- Ajout des modules API enterprise: sales, cash, invoicing, accounting, rules, inventory, pharmacy, procurement, compliance et analytics.
- Ajout de la migration `202606250003_create_commercial_and_enterprise_extensions.js` pour les domaines Sales, Cash, Invoicing, Accounting, Rules, Inventory, Pharmacy, Procurement, Compliance et Analytics.
- Ajout de la documentation active `docs/DATABASE.md` et `docs/API.md`.

## 2026-06-24

- Ajout des migrations programmes, bailleurs et subventions.
- Ajout de l'isolation RLS PostgreSQL pour programmes et bailleurs.
