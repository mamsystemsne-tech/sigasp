# SIGASP Design Language — SDL

Version: 1.1
Date: 2026-07-03
Statut: Reference active frontend React, Storybook et futurs clients Electron/mobile

## 1. Objectif

SIGASP Design Language (SDL) est la couche commune d'identite visuelle, de composants UI, de templates de page et de tokens partages.

Le SDL sert a garantir une experience coherente entre:

- le frontend React ;
- les futurs clients Electron ;
- les futurs clients mobiles ;
- les tableaux de bord executifs et terrain ;
- les workflows d'approbation ;
- les interfaces offline.

Le SDL ne remplace pas la logique metier. Il fournit des primitives de presentation reutilisables. Les pages metier doivent continuer a appeler les use cases et services applicatifs existants.

## 2. Emplacements

```text
frontend/src/design-system/
  components.jsx        # composants SDL React
  icons.jsx             # bibliotheque d'icones metier SVG
  templates.jsx         # templates de pages enterprise
  tokens.js             # tokens consommes par React/Tailwind
  SDL.stories.jsx       # documentation Storybook

frontend/.storybook/
  main.js
  preview.js

packages/design-system/
  package.json
  tokens/sdl-tokens.json
  tokens/index.js
```

## 3. Tokens partages

Les tokens sont la source stable pour React, Electron et futurs clients mobiles.

Source actuelle:

- `frontend/src/design-system/tokens.js` pour l'application React.
- `packages/design-system/tokens/sdl-tokens.json` pour le partage multi-client.

Familles disponibles:

- couleurs marque: `brand.50` a `brand.900` ;
- couleurs semantiques: `success`, `warning`, `danger`, `info` ;
- couleurs metier: procurement, warehouse, pharmacy, finance, accounting, donor, compliance, programs, analytics ;
- surfaces: canvas, default, subtle, muted ;
- texte: default, muted, inverse ;
- espacements ;
- rayons ;
- ombres ;
- polices.

Regle: une couleur, une ombre ou un rayon recurrent doit etre ajoute comme token avant d'etre reutilise largement.

## 4. Bibliotheque d'icones metier

Source: `frontend/src/design-system/icons.jsx`.

Icones disponibles:

- `IconDashboard`
- `IconPurchase`
- `IconWarehouse`
- `IconPharmacy`
- `IconFinance`
- `IconAccounting`
- `IconDonor`
- `IconCompliance`
- `IconWorkflow`
- `IconCrm`
- `IconSales`
- `IconInvoice`
- `IconCash`
- `IconProgram`
- `IconAnalytics`
- `IconNotification`

Regles:

- preferer les icones SDL pour les domaines SIGASP ;
- garder le style stroke simple, lisible et coherent ;
- ne pas introduire d'emoji comme signal d'interface principal dans les nouveaux composants ;
- ajouter une nouvelle icone uniquement si elle correspond a un domaine ou objet metier recurrent.

## 5. Composants React disponibles

Source: `frontend/src/design-system/components.jsx`.

### Navigation

- Tabs

### Content & Layout

- Section
- Card
- PageSurface
- InlineToolbar
- ModalFrame

### Forms & Data

- Button
- Badge
- EnrichedDataTable

### Feedback & Workflow

- EmptyState
- Stepper

### Business & Analytics

- MetricCard

## 6. Templates de page

Source: `frontend/src/design-system/templates.jsx`.

Templates disponibles:

- `ListPageTemplate`: listes filtrables et queues de traitement.
- `FormPageTemplate`: creation/edition avec workflow.
- `TabPageTemplate`: ecrans a onglets.
- `StepPageTemplate`: assistants, validations sequentielles et workflows.
- `ModalPageTemplate`: validation d'actions sensibles.
- `DataTablePageTemplate`: listes enterprise basees sur `EnrichedDataTable`.
- `DashboardPageTemplate`: dashboards executifs, terrain ou domaine.
- `WorkflowPageTemplate`: vues d'instances, transitions et historique.
- `ReportPageTemplate`: rapports bailleurs, exports et analyses.

Regle: une nouvelle page doit reutiliser un template SDL sauf justification documentee dans `docs/DECISIONS.md`.

## 7. Ecrans et navigation enterprise

La navigation frontend est centralisee dans `frontend/src/modules/moduleRegistry.js`.

Les domaines metier couverts par la navigation actuelle incluent:

- Accueil ;
- Approvisionnements ;
- Stocks ;
- Pharmacie ;
- Finance ;
- Conformite ;
- Relations ;
- Reporting ;
- Administration.

La sidebar est scrollable et filtree par RBAC via `usePermissions()`.

## 8. Storybook

Configuration:

- `frontend/.storybook/main.js`
- `frontend/.storybook/preview.js`
- stories: `frontend/src/**/*.stories.jsx`

Commandes:

```bash
npm --prefix frontend run storybook
npm --prefix frontend run build:storybook
```

Storybook utilise:

- `storybook@10.4.6`
- `@storybook/react-vite@10.4.6`
- `@storybook/addon-a11y@10.4.6`

Storybook 10 est utilise car il declare la compatibilite avec Vite 7. Ne pas retrograder vers Storybook 8 sans verifier les peer dependencies Vite.

Note: `build:storybook` peut afficher un avertissement non bloquant s'il ne peut pas ecrire `/home/mamane/.storybook/settings.json`. Le build reste valide si la commande se termine avec code 0.

## 9. Standards de qualite

Chaque composant SDL doit etre:

- accessible ;
- testable ;
- performant ;
- documente ;
- réutilisable ;
- cohérent avec les tokens.

Chaque composant ou template doit documenter:

- cas d'usage ;
- props principales ;
- etats ;
- comportement responsive ;
- exemple Storybook.

## 10. Validations minimales

Avant integration d'une evolution SDL:

```bash
npm --prefix frontend run build
npm --prefix frontend run build:storybook
npm --prefix frontend run e2e -- rbac.e2e.spec.js
```

Validations observees le 2026-07-03:

- build frontend: OK ;
- build Storybook: OK ;
- test RBAC cible: OK.
