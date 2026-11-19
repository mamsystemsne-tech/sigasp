# SIGASP — plateforme métier (NestJS + Knex)

Socle reconstruit à partir de `apps-package.zip`. Le domaine fonctionnel SIGASP est conservé, l'ancien transport Fastify est remplacé par NestJS et Knex devient l'unique autorité d'accès SQL et de migration.

## Pré-requis
- Node.js 22 LTS (ou version compatible indiquée par `engines`), npm 10+
- Docker Engine + Docker Compose v2
- PostgreSQL 16 (fourni par Compose)

## Démarrage local
1. `cp .env.example .env` (PowerShell : `Copy-Item .env.example .env`)
2. Remplacer les secrets `CHANGE_ME_*` par des valeurs locales uniques.
3. `npm install`
4. `docker compose up -d db` (sur un volume neuf, les rôles runtime et migrator sont créés par l'initialisation PostgreSQL)
5. `npm run db:migrate` (connexion migrator)
6. `npm run db:seed`
7. Créer le premier administrateur avec `npm run auth:bootstrap` (voir [Authentification et RBAC](docs/security/AUTHENTICATION-RBAC.md)).
8. `npm run dev`

La configuration est validée au démarrage. `DATABASE_USER`/`DATABASE_PASSWORD` sont réservés à l'API; `MIGRATION_DATABASE_USER`/`MIGRATION_DATABASE_PASSWORD` servent à Knex; `POSTGRES_BOOTSTRAP_USER`/`POSTGRES_BOOTSTRAP_PASSWORD` servent uniquement à initialiser PostgreSQL. Remplacer tous les `CHANGE_ME_*` par des valeurs locales uniques. En production, les secrets runtime, migration et JWT doivent contenir au moins 32 octets et être distincts.

API : `http://localhost:3000/api/v1`; santé : `/health`; Swagger : `/docs`.

Les erreurs HTTP suivent un format stable et portent un `requestId`. Les journaux de requêtes sont au format JSON et excluent le corps et les paramètres de requête. Pour les routes qui reçoivent des données, attacher `ZodValidationPipe` avec leur schéma Zod. La limite par défaut est de 100 requêtes par minute et par adresse IP; son stockage est en mémoire et convient à une instance API unique.

## Docker intégral
L'image API installe uniquement les dépendances runtime via `npm ci` et le lockfile, et n'embarque pas les tests. Pour construire et démarrer l'API : `docker compose up --build -d`. Pour exécuter explicitement les migrations dans un conteneur dédié : `docker compose --profile tools run --rm migrate`. Vérifier ensuite `docker compose ps` et `docker compose logs -f api`.

Les scripts de création des rôles ne s'exécutent que sur un volume PostgreSQL neuf. Sur un volume existant, ne pas supprimer le volume pour les rejouer : inventorier les rôles et appliquer une procédure de transition avec sauvegarde selon [ADR-0004](docs/architecture/ADR-0004-postgresql-role-separation.md).

## Commandes utiles
- `npm test`, `npm run test:unit`, `npm run test:integration`
- `npm run db:status`, `npm run db:migrate`, `npm run db:rollback`, `npm run db:seed`
- `npm run auth:bootstrap` (une seule fois par tenant, avec des variables bootstrap temporaires)
- `npm run check:no-ts`
- `npm run package:zip` (crée `release/sigasp-platform-2.0.0.zip`, sans `.env` ni `node_modules`)

## Important — portée V2
Cette livraison fournit un socle exécutable et la documentation de migration. Elle ne prétend pas avoir converti les 49 modules Fastify en fonctionnalités NestJS terminées. Les modules métier sont initialisés et leurs contrats, dépendances, modèles source et travaux de portage sont tracés dans `docs/`. Les migrations historiques sont conservées comme référence, pas activées dans le nouveau historique.

Lire obligatoirement `docs/00-EXECUTIVE-STATUS.md`, `docs/database/MIGRATION-MAP.md` et `docs/roadmap/IMPLEMENTATION-BACKLOG.md` avant toute mise en production.
