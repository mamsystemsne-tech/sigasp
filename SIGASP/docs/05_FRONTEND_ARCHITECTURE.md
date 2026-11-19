# Frontend Architecture — SIGASP React/Electron

Version: 1.1
Date: 2026-07-03
Statut: Reference technique du frontend

## 1. Vision

Le frontend SIGASP doit être :

- modulaire ;
- évolutif ;
- performant ;
- accessible ;
- compatible offline ;
- basé sur un design system partagé.

## 2. Architecture recommandée

La trajectoire reste Feature-First, avec consolidation progressive depuis la structure actuelle.

```text
src/
  app/
  core/
  modules/
    auth/
    procurement/
    warehouse/
    pharmacy/
    finance/
    accounting/
    crm/
    compliance/
    reporting/
  shared/
  styles/
  routes/
  services/
  store/
  hooks/
```

Structure actuelle notable:

```text
frontend/src/
  components/           # composants historiques partages
  design-system/        # SDL React: tokens, composants, icones, templates, stories
  guards/               # protections RBAC
  hooks/                # hooks UI/session
  layouts/              # layouts proteges et applicatifs
  modules/              # registre de navigation et routes frontend
  pages/                # pages metier existantes
  services/             # API, httpClient, RBAC, offline mutation, sync
  store/                # Zustand stores
  sync/                 # auto-sync frontend
```

## 3. Gestion d'état

- TanStack Query pour les données serveur ;
- Context API ou Zustand pour l'état local de l'interface ;
- stores locaux pour les préférences et l'UI ;
- cache ciblé avec invalidation intelligente.

Le store d'authentification est `frontend/src/store/authStore.js`.

## 4. Routage

- routing déclaratif ;
- routes protégées par RBAC ;
- layouts par domaine ;
- navigation contextuelle selon le rôle utilisateur.

Sources actives:

- `frontend/src/App.jsx`: router principal.
- `frontend/src/layouts/ProtectedLayout.jsx`: layout protege, refresh `/auth/me`, auto-sync.
- `frontend/src/modules/moduleRegistry.js`: routes, sections de navigation, permissions et composants de page.
- `frontend/src/guards/RequirePermission.jsx`: controle d'acces UI.

Regle: toute nouvelle page routable doit passer par `moduleRegistry` et declarer une permission.

## 5. Sécurité côté client

- tokens stockés de manière sécurisée ;
- validation frontale des formulaires ;
- prévention des XSS ;
- permissions UI alignées avec les droits backend ;
- logs d'erreurs sans exposition de secrets.

Le client HTTP actif est `frontend/src/services/httpClient.js`.

Contrat important:

- `http.get/post/patch/put/delete` renvoient directement `response.data`.
- `http.raw.*` renvoie la reponse Axios brute.
- Ne pas ecrire `const { data } = await http.get(...)` avec `httpClient`; utiliser `const data = await http.get(...)`.
- Les anciennes integrations Axios doivent etre migrees progressivement vers ce contrat.

## 6. Offline & synchronisation

- SQLite local si nécessaire ;
- queue de synchronisation ;
- indicateur visible de l'état de sync ;
- gestion des conflits ;
- reprise automatique après reconnexion.

Elements actifs:

- `frontend/src/services/offlineMutation.js`
- `frontend/src/services/syncService.js`
- `frontend/src/sync/useAutoSync.js`
- `frontend/src/components/SyncStatusPill.jsx`
- `frontend/src/pages/OfflineQueueDebugPage.jsx`

## 7. Composants et design system

- bibliothèque partagée dans packages/design-system ;
- Storybook comme système de documentation et d'exploration ;
- tests visuels et unitaires par composant.

SDL actif:

- composants: `frontend/src/design-system/components.jsx`
- icones: `frontend/src/design-system/icons.jsx`
- templates: `frontend/src/design-system/templates.jsx`
- tokens React: `frontend/src/design-system/tokens.js`
- tokens partages: `packages/design-system/tokens/sdl-tokens.json`
- Storybook: `frontend/src/design-system/SDL.stories.jsx`

Templates disponibles:

- liste ;
- formulaire ;
- onglets ;
- stepper ;
- modal ;
- datatable enrichie ;
- tableau de bord ;
- workflow ;
- rapport.

## 8. Internationalisation

- i18n centralisé ;
- support FR / EN ;
- formatage des dates, devises et nombres adapté au contexte.

## 9. Accessibilité

- WCAG 2.2 AA ;
- navigation clavier complète ;
- focus visible ;
- labels explicites ;
- lecteurs d'écran compatibles.

## 10. Performance

- lazy loading des routes ;
- virtualisation des listes longues ;
- pagination côté serveur ;
- préchargement des écrans les plus fréquents ;
- monitoring des temps de rendu.

Point de vigilance actuel: les chunks Storybook et les chunks charts peuvent depasser 500 kB apres minification. Ce n'est pas bloquant aujourd'hui, mais les prochaines optimisations doivent privilegier:

- `manualChunks` Vite pour charts et Storybook si necessaire ;
- lazy loading des pages analytiques ;
- reduction des imports Recharts dans les pages peu frequentes.

## 11. Conventions de développement

- ESLint + Prettier ;
- tests unitaires et d'intégration ;
- couverture minimale sur composants critiques ;
- revue de code obligatoire sur les modules métier ;
- documentation des patterns avant implémentation.

## 12. Commandes de validation frontend

```bash
npm --prefix frontend run build
npm --prefix frontend run build:storybook
npm --prefix frontend run e2e -- rbac.e2e.spec.js
```

Le test RBAC cible est important apres modification de:

- `AppShell` ;
- `moduleRegistry` ;
- `ProtectedLayout` ;
- `rbac.js` ;
- login/session ;
- pages visibles par `AUDITOR`.
