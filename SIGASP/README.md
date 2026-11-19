# SIGASP

SIGASP est un ERP SaaS modulaire destine aux ONG et PME en Afrique. La cible est une plateforme production-grade, securisee, scalable, multi-tenant et offline-first, adaptee aux contextes de faible bande passante et de coupures internet longues.

Le projet regroupe :

- un backend Node.js/Fastify + PostgreSQL + Knex
- un frontend React + Vite + Tailwind
- Docker et une couche `infra/`
- des migrations SQL
- des modules ERP stock, achats, paiements, finance, bailleurs, ONG et synchronisation
- un emplacement `ai-service/` reserve aux futures fonctionnalites IA
- une premiere boucle offline locale via `sql.js` et `POST /api/sync`

## Cible enterprise

SIGASP doit evoluer sans casser l'existant vers :

- isolation multi-tenant reelle cote backend et PostgreSQL
- PostgreSQL Row Level Security sur les tables metier
- authentification enterprise avec access token court, refresh token securise, rotation et invalidation
- RBAC granulaire par role, module et action
- audit logs append-only
- validation systematique des routes et durcissement OWASP
- PostgreSQL obligatoire en production
- SQLite limite au developpement local et au stockage offline embarque
- synchronisation offline industrielle avec file, retries, versioning, idempotence et resolution de conflits
- observabilite, healthchecks, logs structures, graceful shutdown et Docker production
- tests backend critiques avec objectif minimal de 80% de couverture sur les zones sensibles

## Etat actuel

Le projet est deja structure et compile, mais toutes les exigences enterprise ci-dessus ne sont pas encore considerees comme terminees. L'etat courant connu est :

- les dependances backend et frontend sont installees
- les tests unitaires backend passent avec Vitest
- le backend charge correctement
- le frontend build en production
- le backend expose deja des modules ERP principaux
- une boucle offline initiale existe, mais reste a renforcer pour un usage industriel
- le multi-tenant, le RBAC, l'audit, les refresh tokens et la securite doivent etre verifies module par module avant d'etre declares production-ready

Le point qui reste a valider est l'execution complete avec une base PostgreSQL disponible localement. Dans l'etat actuel de l'environnement, `npm run db:init` echoue encore tant que PostgreSQL ou Docker Desktop ne sont pas accessibles.

## Architecture

### Backend

- `backend/src/modules/auth`
- `backend/src/modules/products`
- `backend/src/modules/stock`
- `backend/src/modules/suppliers`
- `backend/src/modules/purchases`
- `backend/src/modules/payments`
- `backend/src/modules/sync`
- `backend/src/modules/dashboard`
- `backend/src/common`
- `backend/src/config`

### Frontend

- `frontend/src/pages`
- `frontend/src/components`
- `frontend/src/services`
- `frontend/src/modules`
- `frontend/src/hooks`
- `frontend/src/layouts`
- `frontend/src/guards`
- `frontend/src/store`
- `frontend/src/offline`
- `frontend/src/sync`

### Infrastructure

- `infra/docker-compose.yml`
- `backend/Dockerfile`
- `frontend/Dockerfile`

### Architecture cible offline-first

```text
Client web/offline ou Electron
        |
SQLite local / cache offline
        |
Sync Queue
        |
Fastify API
        |
PostgreSQL central avec RLS
```

## Stack

### Backend

- Node.js
- Fastify
- PostgreSQL
- Knex
- Zod
- JWT
- bcryptjs
- RBAC par permissions
- plugins de securite attendus : `@fastify/helmet`, `@fastify/rate-limit`

### Frontend

- React + Vite
- TailwindCSS
- React Query
- Zustand
- Axios
- Recharts
- SQL.js

#### Composants cles

- **AppShell** : Layout principal avec navigation sidebar fixe (gauche) et zone de contenu scrollable (droite). Structure : `h-screen overflow-hidden` au niveau racine, `aside overflow-y-auto` pour navigation, `main flex-1 min-h-0 overflow-auto` pour contenu.

- **PageHeader** : En-tete collant (sticky) realisable sur chaque page principale. CSS : `sticky top-6 z-10 w-full rounded-[28px] bg-white border border-slate-200/80 p-6 shadow-xl`. Affiche titre, description et actions. Utilise dans toutes les pages principales de l'application, y compris Dashboard, Finance, Produits, Stock, Achats et Paiements.

- **DetailPanel** : Wrapper pour les vues detail (stock, achats, etc.). En-tete sticky avec eyebrow, titre, description et bouton Fermer. Contenu independamment scrollable. CSS : header `sticky top-0 z-10 bg-white border-b border-slate-200/80 p-6`, contenu `overflow-y-auto`.

- **Page de connexion** : Design renové avec un layout split-card, espaces generaux plus confortables, inputs arrondis, et ombres douces pour un rendu moderne et lisible.

- **ProtectedLayout** : Guard React pour routes protegees. Valide authentification et permissions avant rendu.

- **moduleRegistry.js** : Source unique de verite pour routes, navigation, permissions et composants de module.

## Fonctionnalites couvertes

- authentification JWT
- RBAC historique `ADMIN / MANAGER / AGENT`
- CRUD produits
- CRUD fournisseurs
- entrees / sorties de stock avec calcul dynamique
- commandes d'achat avec lignes et reception partielle ou complete
- paiements lies aux commandes
- dashboard analytique
- synchronisation offline-first via `POST /api/sync`

## Roles cibles

Le RBAC enterprise cible les roles suivants :

- `SUPER_ADMIN`
- `ORG_ADMIN`
- `PROCUREMENT`
- `FINANCE`
- `PHARMACY`
- `WAREHOUSE`
- `AUDITOR`
- `VIEWER`

Les permissions doivent couvrir lecture, ecriture, suppression, export et administration par module. Le backend reste la source d'autorite; le frontend ne fait que masquer ou adapter l'interface selon les permissions.

## Synchronisation offline

Le frontend maintient une base locale et une table `sync_queue` avec :

- `id`
- `table_name`
- `operation`
- `payload`
- `synced`

Le backend applique les lots via `/api/sync` avec :

- idempotence par `operationId`
- retry cote client
- strategie simple `last-write-wins`
- distinction entre succes, echec retryable et conflit `server-newer`
- etat visible de la file offline dans l'interface
- resolution de conflit par entree avec `garder local` (rejeu force) ou `garder serveur` (abandon)

La cible industrielle ajoute :

- registry des appareils
- checksums
- versions d'entites
- politiques de retry explicites
- statut de sync persistant
- idempotence forte
- resolution de conflits documentee par module

## Variables d'environnement

Copier `.env.example` vers `.env`.

Variables principales :

```env
APP_NAME=SIGASP
NODE_ENV=development
PORT=3000
HOST=0.0.0.0
DB_PASSWORD=change_me
DATABASE_URL=postgresql://sigasp_admin:change_me@localhost:5432/sigasp_main
JWT_SECRET=sigasp_dev_secret
JWT_EXPIRES_IN=8h
REFRESH_TOKEN_EXPIRES_IN_DAYS=30
REFRESH_TOKEN_COOKIE_NAME=sigasp_refresh_token
COOKIE_SECURE=false
SYNC_NODE_ID=sigasp-web-node
FRONTEND_URL=http://localhost:5174
```

En production :

- `DATABASE_URL` doit pointer vers PostgreSQL.
- `JWT_SECRET` doit etre robuste et fourni par l'environnement.
- Les cookies de refresh token doivent etre `httpOnly`, `sameSite=strict` et `secure`.
- Aucun secret ne doit etre commite dans le depot.

> Remarque : si PostgreSQL local n'est pas accessible, `npm run db:init` peut échouer. Si `PORT=3000` est déjà occupé, arrêter l'instance backend en cours . Si le serveur frontend utilise déjà le port `5174`, arrêter l'ancienne instance Vite ou modifier la configuration du port.

## Installation

### Backend

```bash
npm run setup
npm run db:up    # nécessite Docker ou une base PostgreSQL locale
npm run db:init
npm start
```

> Si `npm run db:up` n'est pas possible dans votre environnement, assurez-vous qu'une instance PostgreSQL fonctionne déjà sur `localhost:5432`.

### Frontend

```bash
npm run frontend:dev
```

## Docker

```bash
npm run docker:up
```

Services attendus :

- API : `http://localhost:3000`
- Frontend : `http://localhost:5174`
- PostgreSQL : `localhost:5432`

## Priorites de durcissement

1. Auditer backend, frontend, Docker, migrations, auth, multi-tenant, sync, performances et structure des modules.
2. Finaliser l'isolation multi-tenant et PostgreSQL RLS sur les tables metier.
3. Refactorer l'authentification avec refresh tokens securises et rotation.
4. Completer le RBAC enterprise.
5. Ajouter des audit logs append-only.
6. Imposer validation de routes, rate limiting, CORS strict, helmet et protections OWASP.
7. Clarifier SQLite comme base locale/offline uniquement et PostgreSQL comme base centrale.
8. Industrialiser la synchronisation offline.
9. Ajouter observabilite, Docker production et monitoring.
10. Couvrir les zones critiques par tests unitaires et integration.
11. Structurer le frontend en modules, services, hooks, layouts, guards, offline et sync.
12. Garder une architecture modulaire avec services, repositories, erreurs standardisees et SQL parametre.

## Livrables attendus pour la trajectoire enterprise

- rapport d'audit detaille
- liste de corrections priorisee
- refactor backend progressif
- refactor frontend progressif
- migrations SQL
- securite enterprise
- tests
- Docker production
- documentation technique

## Endpoints principaux

### Authentification

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/users`
- `GET /api/auth/users`
- `PATCH /api/auth/users/:id`
- `PATCH /api/auth/users/:id/password`
- `DELETE /api/auth/users/:id`

### Produits

- `GET /api/products`
- `GET /api/products/:id`
- `POST /api/products`
- `PATCH /api/products/:id`
- `DELETE /api/products/:id`

### Stock

- `GET /api/stock/entries`
- `GET /api/stock/entries/:id`
- `GET /api/stock/products/:productId/summary`
- `POST /api/stock/entries`

### Fournisseurs

- `GET /api/suppliers`
- `GET /api/suppliers/:id`
- `POST /api/suppliers`
- `PATCH /api/suppliers/:id`
- `DELETE /api/suppliers/:id`

### Achats

- `GET /api/purchase-requests`
- `GET /api/purchase-requests/:id`
- `POST /api/purchase-requests`
- `PUT /api/purchase-requests/:id`
- `POST /api/purchase-requests/:id/submit`
- `POST /api/purchase-requests/:id/approve`
- `POST /api/purchase-requests/:id/reject`
- `DELETE /api/purchase-requests/:id`
- `GET /api/purchases`
- `GET /api/purchases/:id`
- `POST /api/purchases`
- `PATCH /api/purchases/:id`
- `POST /api/purchases/:id/receive`
- `DELETE /api/purchases/:id`

### Paiements

- `GET /api/payments`
- `GET /api/payments/:id`
- `POST /api/payments`
- `PATCH /api/payments/:id`
- `DELETE /api/payments/:id`

### Synchronisation

- `POST /api/sync`

### Tableau de bord

- `GET /api/dashboard/metrics`

### Modules SaaS et pilotage

- `GET /api/subscriptions`
- `GET /api/alerts`
- `POST /api/alerts`
- `PATCH /api/alerts/:id`
- `POST /api/alerts/:id/acknowledge`
- `GET /api/alerts/smart/active`
- `POST /api/alerts/smart/refresh`
- `GET /api/documents`
- `POST /api/documents`

## Base de donnees

- migrations : [backend/db/migrations/202604020001_create_sigasp_schema.js](backend/db/migrations/202604020001_create_sigasp_schema.js)
- seed : [backend/db/seeds/001_sigasp_seed.js](backend/db/seeds/001_sigasp_seed.js)
- schema SQL : [backend/sql/init/001_schema.sql](backend/sql/init/001_schema.sql)

Compte seed :

- email : `admin@sigasp.local`
- mot de passe : `Admin123!`

Ce compte seed est reserve au developpement, aux tests et aux demonstrations controlees. En production reelle, il doit etre remplace, desactive ou force a changer de mot de passe avant ouverture aux utilisateurs.

## Tests

```bash
npm test
```

Les tests unitaires backend sont poses dans `backend/tests/*.spec.js`.

Pour lancer uniquement la suite d'integration API :

```bash
npm run test:integration
```

Cette commande couvre maintenant :

- `auth`, `purchases`, `payments`
- `products`, `suppliers`, `stock`, `sync`

Pour lancer les tests E2E frontend (Playwright) :

```bash
npm run frontend:e2e
```

Prerequis E2E :

- backend demarre sur `http://localhost:3000`
- frontend demarre sur `http://localhost:5174`
- base PostgreSQL accessible et jeu de donnees de test disponible

Couverture E2E actuelle :

- flux principal : login, navigation, creation fournisseur/produit, mouvement de stock, panneau sync
- flux erreurs : identifiants invalides, token expire, validations frontend bloquantes

## Verification qualite

Pour lancer un controle rapide backend + frontend :

```bash
npm run quality
```

Ce script :

- verifie le chargement de l'API et les endpoints `/health` et `/status`
- verifie que le frontend build correctement
- verifie indirectement les logs d'erreur structures via les checks API

En local, le backend écoute par défaut sur `http://localhost:3000`.
Les vérifications de santé doivent utiliser HTTP, par exemple :

```bash
curl -sf http://localhost:3000/health | jq
```

## Limites actuelles

- le runtime complet n'est pas encore valide tant que PostgreSQL local ou Docker Desktop n'est pas disponible
- le frontend est plus avance en consultation et structure qu'en formulaires CRUD complets
- la synchronisation offline reste volontairement simple et doit encore etre durcie

## Documentation associee

- [docs/README.md](docs/README.md) - Index documentaire et source de verite active
- [docs/CONTEXT.md](docs/CONTEXT.md)
- [docs/CAHIER_DES_CHARGES.md](docs/CAHIER_DES_CHARGES.md)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/ROADMAP.md](docs/ROADMAP.md)
- [docs/TODO.md](docs/TODO.md)
- [docs/DECISIONS.md](docs/DECISIONS.md)
- [docs/A_CORRIGER_VITE.md](docs/A_CORRIGER_VITE.md) - Registre court des confusions documentaires restantes
- [docs/DEPLOYMENT_CHECKLIST.md](docs/DEPLOYMENT_CHECKLIST.md) - Checklist rapide pré-déploiement
- [docs/DEPLOYMENT_CHECKLIST_ADVANCED.md](docs/DEPLOYMENT_CHECKLIST_ADVANCED.md) - Checklist complète (11 phases) pour production
- [docs/GUIDE_TEST_MANUEL.md](docs/GUIDE_TEST_MANUEL.md) - Guide complet tests manuels (unitaires, intégration, E2E, flux complets, sécurité)
- [docs/archive/README.md](docs/archive/README.md) - Anciens audits, anciennes roadmaps, livrables et rapports historiques

# git init 
 # git add README.md 
 # git commit -m "premier commit" 
 # git branch -M main 
 # git remote add origin https://github.com/m-harounagarba-dev/sigasp.git
 #  git push -u origin main