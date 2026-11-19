# Architecture

## Intention

La base cible doit rester modulaire, simple a lancer et facile a faire evoluer.

## Base cible envisagee

- monolithe modulaire backend + frontend
- backend Node.js avec Fastify
- PostgreSQL comme base principale
- Knex pour acces base, migrations et seeds
- frontend React + Vite pour le poste admin
- support Docker pour environnement local et serveur
- architecture multi-tenant avec isolation par organisation
- isolation tenant par `tenant_id` cote backend et PostgreSQL RLS en production
- separation racine en `backend/`, `frontend/`, `ai-service/`, `infra/` et `docs/`

## Orientation de fusion

- conserver la structure applicative de `sigasp-erp`
- integrer les routes et la logique inventaire de `sigasp-infra`
- unifier la configuration d'environnement
- ajouter une strategie de bootstrap de base de donnees

## Fusion actuellement mise en place

- `backend/src/app.js` centralise le serveur Fastify
- `backend/src/plugins/db.js` expose Knex et `withTenantContext` pour executer les requetes critiques sous contexte tenant transactionnel
- `backend/src/plugins/auth.js` porte le JWT, bcrypt et les gardes RBAC
- `backend/src/plugins/audit.js` journalise les actions sensibles dans `audit_logs`
- `backend/src/modules/auth`, `products`, `stock`, `suppliers`, `purchases`, `payments`, `sync`, `dashboard` suivent le decoupage routes / services / repositories
- `backend/db/migrations` et `backend/db/seeds` remplacent le bootstrap SQL unique
- `frontend/` heberge l'application React ERP
- `infra/docker-compose.yml` orchestre PostgreSQL, API et frontend

## Structure courante

- `backend/src/common/` : erreurs, auth, RBAC, validation, acces base
- `backend/src/config/` : environnement
- `backend/src/modules/` : modules metier backend
- `backend/db/migrations/` : schema evolutif PostgreSQL
- `backend/db/seeds/` : donnees d'amorcage
- `frontend/src/pages/` : pages metier
- `frontend/src/components/` : composants UI reutilisables
- `frontend/src/services/` : couche API et sync
- `frontend/src/store/` : etat auth
- `frontend/src/offline/` : base locale SQL.js et file de sync
- `ai-service/` : reserve IA sans runtime actif
- `infra/` : fichiers d'infrastructure et Docker Compose

## Schema metier actuel

- `organizations`: isolation multi-tenant par entreprise
- `users`: comptes internes et roles historiques/enterprise par organisation
- `products`: catalogue par organisation
- `stock_entries`: entrees et sorties de stock par organisation
- `suppliers`: annuaire fournisseurs par organisation
- `purchases`: entetes de commandes d'achat par organisation
- `purchase_items`: lignes de commandes par organisation
- `payments`: paiements lies aux commandes par organisation
- `sync_logs`: journal serveur des synchronisations appliquees par organisation
- `audit_logs`: journal append-only cible des actions sensibles avec tenant, utilisateur, module, action, donnees avant/apres, IP et device

## Flux actuellement poses

- authentification JWT avec contexte `tenant_id` et `organizationId`
- controle d'acces RBAC par permissions de module au sein de l'organisation
- CRUD produits filtres par organisation
- mouvements de stock a calcul dynamique par organisation
- commandes d'achat avec lignes et reception par organisation
- paiements lies aux commandes par organisation
- synchronisation offline-first SQLite vers API avec filtrage organisation
- dashboard analytique React alimente par l'API avec donnees organisation

## Frontend Structure

### Layout principal

- **AppShell** : conteneur racine avec `h-screen overflow-hidden`. Contient:
  - `aside` : navigation sidebar fixe avec `overflow-y-auto` pour scrolling interne
  - `main` : zone de contenu avec `flex-1 min-h-0 overflow-auto` pour scrolling independant
  - Mobile nav integree dans la zone scrollable pour responsive

### Composants de page

- **PageHeader** : en-tete collant (`sticky top-6 z-10 w-full rounded-[28px] bg-white border border-slate-200/80 p-6 shadow-xl`) avec titre, description et actions. Reutilise dans toutes les pages principales de l'application pour uniformiser les en-tetes de module.
- **Panel** : surface carte blanche standardisée pour les sections de filtre, tableaux et vues intermédiaires. Utilise `rounded-[28px] bg-white p-6 shadow-lg` pour les sections de page secondaires et garantit une présentation cohérente.
- **DetailPanel** : wrapper pour les vues detail avec en-tete sticky (`sticky top-0 z-10 bg-white border-b border-slate-200/80 p-6`), contenu scrollable independant (`overflow-y-auto`).

### Routage et permissions

- **moduleRegistry.js** : source unique pour routes, navigation, modules et permissions
- **ProtectedLayout** : wrapper React pour routes protegees avec validation auth et permissions
- **RequirePermission** : guard d'autorisation granulaire par module et action
- **usePermissions** : hook centralise pour verifier permissions cote UI

### Services

- **api.js** : client HTTP centralise avec refresh token automatique et cookies
- **syncService.js** : orchestration offline-first avec retry, idempotence et gestion de conflits
- **useAutoSync** : hook pour synchronisation automatique

### Styling

Tous les composants utilisent Tailwind CSS avec:
- glassmorphism pour coherence (`bg-white/95 backdrop-blur-sm`)
- design system coherent avec echelles espacements/couleurs
- scroll behavior: `h-screen overflow-hidden` au niveau racine, conteneurs scrollables avec `min-h-0 overflow-auto`

## Securite multi-tenant cible

- les tables metier portent `organization_id` pour compatibilite historique et `tenant_id` pour l'isolation SaaS cible
- les ecritures critiques propagent `tenant_id` depuis `request.user`
- les routes metier critiques utilisent `withTenantContext` pour initialiser PostgreSQL RLS dans une transaction
- PostgreSQL doit utiliser un role applicatif sans `BYPASSRLS`
- les migrations RLS activent `FORCE ROW LEVEL SECURITY` sur les tables metier supportees

## Etat de maturite

- le backend est structure et les modules principaux sont relies a l'application
- le frontend couvre deja les pages principales et le dashboard
- la synchronisation offline est preparee avec une approche simple et explicite
- la verification complete runtime reste dependante d'un PostgreSQL local ou Docker disponible
- la suite backend SQLite/Vitest passe, mais une validation PostgreSQL RLS reelle reste obligatoire avant production

## Points a cadrer

- politique de retry et resolution de conflit plus fine que `last-write-wins`
- couverture E2E frontend + backend
- scenarios multi-entrepots si le besoin apparait
- gestion des organisations (creation, configuration, facturation)
