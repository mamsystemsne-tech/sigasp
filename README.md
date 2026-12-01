# SIGASP — plateforme métier (NestJS + Knex)

Socle reconstruit à partir de `apps-package.zip`. Le domaine fonctionnel SIGASP est conservé, l'ancien transport Fastify est remplacé par NestJS et Knex devient l'unique autorité d'accès SQL et de migration.

## Pré-requis
- Node.js 22 LTS (ou version compatible indiquée par `engines`), npm 10+
- Docker Engine + Docker Compose v2
- PostgreSQL 16 (fourni par Compose)

## Démarrage local
### Livrable Windows local prêt à lancer

Télécharger ou extraire `release/sigasp-platform-2.0.0.zip`, puis depuis la racine extraite :

```bat
START-MVP.bat
```

Le lanceur vérifie Docker, crée `.env.mvp.local` avec des secrets aléatoires si
absent, construit les quatre images locales, démarre PostgreSQL isolé, applique
les migrations Knex actives, initialise le tenant `SIGASP-DEV`, bootstrappe
un administrateur local au besoin et démarre API/web. Il n'affiche ni n'archive
les mots de passe. Les valeurs locales restent dans `.env.mvp.local`, exclu de
Git. Réexécuter le lanceur est idempotent pour le tenant et les migrations.

```powershell
npm run mvp:start
npm run mvp:package
```

Archive livrable :
`release/sigasp-platform-2.0.0.zip`

Contrôle externe :
`release/sigasp-platform-2.0.0.zip.sha256.txt`

Ce livrable démarre uniquement un environnement local isolé. Il ne fournit ni
registres d'images distants, ni TLS, ni CI GitHub distante, ni approbation
RPO/RTO/sauvegarde/production. Ne pas reprendre les credentials locaux en
production.

1. `cp .env.example .env` (PowerShell : `Copy-Item .env.example .env`)
2. Remplacer les secrets `CHANGE_ME_*` par des valeurs locales uniques.
3. `npm install`
4. `docker compose up -d db` (sur un volume neuf, les rôles runtime et migrator sont créés par l'initialisation PostgreSQL)
5. `npm run db:migrate` (connexion migrator)
6. `npm run db:seed`
7. Créer le premier administrateur avec `npm run auth:bootstrap` (voir [Authentification et RBAC](docs/security/AUTHENTICATION-RBAC.md)).
8. Copier `apps\web\.env.example` vers `apps\web\.env.local`.
9. `npm run dev` (API sur `http://localhost:3000`, web sur `http://localhost:3001`).

La configuration est validée au démarrage. `DATABASE_USER`/`DATABASE_PASSWORD` sont réservés à l'API; `MIGRATION_DATABASE_USER`/`MIGRATION_DATABASE_PASSWORD` servent à Knex; `POSTGRES_BOOTSTRAP_USER`/`POSTGRES_BOOTSTRAP_PASSWORD` servent uniquement à initialiser PostgreSQL. Remplacer tous les `CHANGE_ME_*` par des valeurs locales uniques. En production, les secrets runtime, migration et JWT doivent contenir au moins 32 octets et être distincts. `MFA_ENCRYPTION_KEY` doit encoder exactement 32 octets aléatoires en base64url et rester identique entre les réplicas.

API : `http://localhost:3000/api/v1`; santé : `/health`; Swagger : `/docs`.

## Interface web MVP
Le premier parcours UI consulte les commandes Procurement et enregistre des réceptions append-only via les routes API existantes. Il ne propose ni modification ni suppression de commande/réception.

1. Vérifier `NEXT_PUBLIC_SIGASP_API_URL` dans `apps\web\.env.local`.
2. Autoriser `http://localhost:3001` dans `CORS_ORIGINS` du `.env` API.
3. Démarrer PostgreSQL et l’API avec les étapes ci-dessus; `npm run dev` lance les deux workspaces.
4. Ouvrir `http://localhost:3001`.

L’URL `NEXT_PUBLIC_SIGASP_API_URL` est publique et est intégrée au build Next.js; la renseigner avant le build de production. Les jetons restent uniquement en mémoire dans l’onglet; un rechargement exige une nouvelle connexion. Les permissions serveur restent l’autorité. Le shell et le cadre d’accès Gull sont adaptés avec l’autorisation explicite du demandeur; les routes et l’authentification restent SIGASP. Voir [ADR-0016](docs/architecture/ADR-0016-web-api-session.md), [ADR-0017](docs/architecture/ADR-0017-deployable-mvp-packaging.md) et [l’évaluation UI/UX LIBRARY](docs/roadmap/LIBRARY-WEB-UI-ASSESSMENT.md). Les 2 E2E mock valident l’UI simulée; les 2 E2E réels couvrent le parcours local contre NestJS/PostgreSQL jetables, CORS local et permissions réelles des rôles de test, sans certifier la configuration de production.

Les erreurs HTTP suivent un format stable et portent un `requestId`. Les journaux de requêtes sont au format JSON et excluent le corps et les paramètres de requête. Pour les routes qui reçoivent des données, attacher `ZodValidationPipe` avec leur schéma Zod. La limite par défaut est de 100 requêtes par minute et par adresse IP; son stockage est en mémoire et convient à une instance API unique.

## Docker intégral
Compose fournit PostgreSQL sur `127.0.0.1:5432`, l'API sur `127.0.0.1:3000` et le web sur `127.0.0.1:3001`. Les images `sigasp-api:local`, `sigasp-api-migrate:local` et `sigasp-web:local` sont construites depuis le lockfile; API et web s'exécutent sans privilèges, avec filesystem read-only. Le web utilise la sortie Next.js standalone et n'embarque que les assets présents dans `apps/web/public`.

Après avoir rempli les secrets locaux de `.env`, démarrer le service PostgreSQL, appliquer explicitement les migrations Knex actives, puis démarrer les deux applications :

```powershell
docker compose up -d db
npm run docker:migrate
npm run docker:up
```

Le job `migrate` n'est jamais lancé automatiquement par `docker:up`; il ne cible que l'historique Knex actif, pas les migrations archivées. Le volume `sigasp_pgdata` est conservé par `docker:down`. Les ports hôte restent liés à `127.0.0.1`; pour un accès distant, placer un reverse proxy TLS sur le même hôte et définir `NEXT_PUBLIC_SIGASP_API_URL` ainsi que `CORS_ORIGINS` avant le build. Cette configuration de développement/qualification ne constitue pas un GO production.

Vérifier ensuite `docker compose ps` et `docker compose logs -f api web`.

Les scripts de création des rôles ne s'exécutent que sur un volume PostgreSQL neuf. Sur un volume existant, ne pas supprimer le volume pour les rejouer : inventorier les rôles et appliquer une procédure de transition avec sauvegarde selon [ADR-0004](docs/architecture/ADR-0004-postgresql-role-separation.md).

## Commandes utiles
- `npm test`, `npm run test:unit`, `npm run test:integration`
- `npm run dev:api`, `npm run dev:web`, `npm run dev`
- `npm run build`, `npm run test:web`, `npm run test:e2e:web`, `npm run test:e2e:web:real`
- `npm run db:status`, `npm run db:migrate`, `npm run db:rollback`, `npm run db:seed`
- `npm run docker:build`, `npm run docker:migrate`, `npm run docker:up`, `npm run docker:down`
- `npm run auth:bootstrap` (une seule fois par tenant, avec des variables bootstrap temporaires)
- `npm run check:no-ts`
- `npm run package:zip` (crée `release/sigasp-platform-2.0.0.zip`, sans `.env` ni `node_modules`)

## Important — portée V2
Cette livraison fournit un socle exécutable et la documentation de migration. Elle ne prétend pas avoir converti les 49 modules Fastify en fonctionnalités NestJS terminées. Les modules métier sont initialisés et leurs contrats, dépendances, modèles source et travaux de portage sont tracés dans `docs/`. Les migrations historiques sont conservées comme référence, pas activées dans le nouveau historique.

Lire obligatoirement `docs/00-EXECUTIVE-STATUS.md`, `docs/database/MIGRATION-MAP.md` et `docs/roadmap/IMPLEMENTATION-BACKLOG.md` avant toute mise en production.
