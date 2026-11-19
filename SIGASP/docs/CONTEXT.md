# Context

## Resume rapide

SIGASP n'est plus seulement une base d'inventaire fusionnee. Le projet est maintenant structure comme un ERP monolithe modulaire avec :

- un backend Fastify
- PostgreSQL comme base principale
- Knex pour migrations et seeds
- un frontend React/Vite pour le poste d'administration
- une premiere boucle offline-first via SQLite local dans le frontend et `POST /api/sync` cote API

## Etat actuel du code

Les briques actuellement posees dans le repo sont :

- `backend/src/modules/auth` : inscription, connexion, profil et CRUD utilisateurs cote administration
- `backend/src/modules/products` : CRUD produit
- `backend/src/modules/stock` : entrees, sorties et resume dynamique du stock
- `backend/src/modules/suppliers` : CRUD fournisseur
- `backend/src/modules/purchases` : commandes d'achat avec lignes et reception
- `backend/src/modules/payments` : paiements lies aux commandes
- `backend/src/modules/sync` : application de batches offline avec idempotence simple
- `backend/src/modules/dashboard` : agregats pour cartes et graphiques
- `frontend/` : interface React avec pages Connexion, Tableau de bord, Produits, Stock, Fournisseurs, Demandes d'achat, Commandes, Paiements, Abonnements, Alertes et Documents
- `backend/` : API Fastify, migrations, seeds, tests et scripts de verification
- `infra/` : orchestration Docker
- `ai-service/` : emplacement reserve aux futures capacites IA

## Verification deja faite

- les dependances backend et frontend sont installees
- les tests unitaires Vitest passent localement
- le backend charge sans erreur de syntaxe
- le frontend compile en build de production

## Point de blocage actuel

Le demarrage complet n'est pas encore verifie de bout en bout a cause de l'environnement local :

- PostgreSQL n'ecoute pas actuellement sur `localhost:5432`
- Docker Desktop / le moteur Docker reste indisponible depuis cette session
- une attente de port `3000` peut provoquer `EADDRINUSE` si une instance backend est deja lancee

Consequence :

- `npm run db:init` echoue tant que la base n'est pas joignable
- le projet est structure et compile, mais pas encore valide sur un flux runtime complet backend + base + frontend

## Risques principaux

- absence de verification E2E reelle tant que PostgreSQL n'est pas accessible
- synchronisation offline encore simple avec strategie `last-write-wins`
- frontend encore plus avance en consultation et structure qu'en formulaires CRUD complets
- plusieurs formulaires avances existent maintenant, mais les flux fichiers reels et certains workflows d'approbation restent a valider avec PostgreSQL

## Direction retenue

- conserver le choix monolithe modulaire
- stabiliser d'abord le runtime local complet
- conserver une logique metier simple, mais avec isolation SaaS multi-tenant obligatoire des la V1
- deriver `tenant_id` et `organization_id` depuis l'acteur authentifie, jamais depuis les payloads standards
- renforcer ensuite les scenarios offline, les tests d'integration et les formulaires frontend
- maintenir un seul jeu coherent de modules et d'utilitaires, sans doublons herites
