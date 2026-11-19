<!-- ARCHIVE: document historique, ne pas utiliser comme source de verite courante. Voir docs/README.md. -->

# Audit global SIGASP - 2026-05-26

Statut: audit initial du prompt `prompt_codex_complet_sigasp_refonte_audit.md`  
Perimetre: documentation projet, structure backend/frontend, routes API, migrations, securite, multi-tenant, offline sync et controles locaux  
Verdict: socle solide, mais non declarable production SaaS enterprise avant validation PostgreSQL/RLS reelle et alignement des modules secondaires

## Synthese executive

SIGASP a deja une base avancee: monolithe Fastify modulaire, PostgreSQL cible, Knex, React/Vite, RBAC enterprise amorce, refresh tokens rotatifs, audit logs, schemas stricts sur les modules coeur et tests backend. Les controles locaux passent: `npm test` valide 16 fichiers / 62 tests, et `npm --prefix frontend run build` compile le frontend.

Le risque principal n'est plus l'absence de structure, mais l'heterogeneite: les modules coeur (`products`, `suppliers`, `stock`, `purchases`, `payments`, `sync`) sont nettement plus durcis que plusieurs modules recents (`warehouses`, `internal-transfers`, `purchase-requests`, `budgets`, `reports`, etc.). Cette asymetrie peut creer des fuites multi-tenant, du mass assignment, des contrats API flous et des bugs PostgreSQL non vus par SQLite.

## Forces confirmees

- Backend Fastify centralise dans `backend/src/app.js` avec plugins `db`, `audit`, `observability`, `security`, `auth`.
- Modules nombreux deja raccordes: auth, organizations, dashboard, finance, products, purchases, purchase requests, quotes, stock, suppliers, subscriptions, alerts, documents, budgets, warehouses, transfers, audit logs, reports, sync.
- RBAC enterprise present dans `backend/src/common/rbac.js`, avec `AUDITOR` limite aux permissions de lecture.
- Refresh tokens haches, rotation et detection de reuse couvertes par tests.
- Audit logs append-only testes.
- Frontend structure autour de registry, guards, services API, offline local et pages metier.
- Documentation abondante: cahier des charges, architecture, decisions, runbooks et roadmap enterprise.

## Risques P0 / P1

### P0 - Validation PostgreSQL/RLS encore non prouvee de bout en bout

Le README et le cahier des charges disent explicitement que PostgreSQL reel reste a valider. Les tests actuels passent localement, mais majoritairement en contexte compatible SQLite/Vitest. La production cible exige pourtant RLS `FORCE`, role applicatif sans `BYPASSRLS`, contraintes SQL PostgreSQL et migrations executees sur base reelle.

Actions recommandees:

- Lancer une base PostgreSQL locale ou Docker et executer `npm run db:init`.
- Ajouter une suite integration PostgreSQL dediee RLS: tenant A ne lit/ecrit jamais tenant B, y compris via routes secondaires.
- Tester les migrations 2026-05-26 sur PostgreSQL avant toute promotion, notamment les `ALTER TABLE ... ADD CONSTRAINT IF NOT EXISTS`, qui doivent etre verifies sur la version PostgreSQL cible.

### P0 - Modules secondaires non uniformement tenant-aware

Plusieurs routes et repositories ne derivent pas systematiquement le contexte depuis `request.user`, ou ne filtrent pas par `organization_id`/`tenant_id`.

Exemples observes:

- `backend/src/modules/internal-transfers/routes.js:12` lit `organization_id` depuis `request.query`, puis le transmet au service.
- `backend/src/modules/warehouses/repository.js:14` liste tous les entrepots sans filtre organisation/tenant.
- `backend/src/modules/warehouses/repository.js:27` cherche un entrepot par `id` seul.
- `backend/src/modules/warehouses/repository.js:109` cree une location sans `tenant_id` ni `organization_id`.

Actions recommandees:

- Interdire `organization_id` dans les payloads/query standards des routes metier, sauf endpoints plateforme explicitement reserves.
- Passer `request.user` ou un contexte tenant normalise a tous les services/repositories secondaires.
- Appliquer `fastify.withTenantContext` aux ecritures et lectures critiques des modules secondaires.

### P1 - Schemas Fastify stricts encore partiels

`backend/src/common/httpSchemas.js` contient des schemas pour de nombreux modules, mais l'import n'est utilise que par les routes coeur (`products`, `suppliers`, `stock`, `purchases`, `payments`, `sync`). Les tests emettent aussi des avertissements AJV strict mode: `missing type "object"` sur certains schemas.

Actions recommandees:

- Raccorder les schemas deja existants aux routes `alerts`, `documents`, `reports`, `budgets`, `warehouses`, `warehouse-transfers`, `internal-transfers`, `stock-disposal`, `purchase-requests`.
- Corriger les schemas sans `type: "object"` pour supprimer les warnings AJV.
- Ajouter progressivement des `response` schemas sur les routes principales.

### P1 - Purchase requests expose encore trop de logique HTTP/metier dans le controller

Le module `purchase-requests` est plus ancien dans son style. Le controller capture les erreurs et renvoie souvent `500` avec `error.message`, ce qui contourne le handler d'erreur standardise. Le service construit aussi `orderBy(sortBy, sortOrder)` depuis la query sans allowlist stricte visible (`backend/src/modules/purchase-requests/service.js:205` a `sortBy`/`sortOrder` dynamiques).

Actions recommandees:

- Migrer le module vers le style routes/service/repository des modules coeur.
- Ajouter schemas Fastify stricts pour params, query et body.
- Remplacer `try/catch reply.code(500)` par des `AppError` standardises.
- Allowlist stricte des champs de tri.

### P1 - Rate limit auth partiellement inoperant sans Redis

Le plugin securite enregistre un rate limit global via `@fastify/rate-limit`, mais le rate limit auth additionnel s'appuie sur `fastify.redis?.get/incr/expire`. Aucun plugin Redis n'est raccorde dans l'app actuelle, donc cette couche stricte devient no-op quand Redis est absent.

Actions recommandees:

- Utiliser `@fastify/rate-limit` avec des options par route pour `/api/auth/login` et `/api/auth/register`.
- Ajouter des tests d'abus auth sans Redis.
- Ne documenter Redis/BullMQ qu'une fois le composant effectivement integre.

### P1 - Offline sync encore permissive

`POST /api/sync` est mieux cadre que les premiers etats, mais reste volontairement simple: payload libre par table autorisee, idempotence par `operationId`, resolution generique et strategie proche `last-write-wins`.

Actions recommandees:

- Introduire `device_registry`, checksum payload et version d'entite dans le flux applicatif, pas seulement en migrations.
- Ajouter tests de conflits par module: produit, stock, achat, paiement.
- Journaliser les conflits dans une table exploitable par UI et audit.

## Contradictions / points a clarifier

- Le prompt actif mentionne Express, alors que le projet courant est Fastify. La trajectoire doit conserver Fastify: c'est coherent avec README, architecture, plugins, schemas et tests.
- `docs/DECISIONS.md` conserve une ancienne decision du 2026-04-02 indiquant le retrait du multi-tenant du perimetre immediat. Les decisions plus recentes et le cahier des charges imposent maintenant le multi-tenant enterprise. Il faut conserver cette trace historique, mais considerer la cible actuelle comme multi-tenant SaaS.
- Certaines documentations anciennes annoncent des modules orphelins alors que `backend/src/app.js` raccorde aujourd'hui beaucoup plus de modules. Les rapports historiques doivent etre lus comme archives, pas comme etat courant.

## Plan de correction recommande

1. P0 PostgreSQL: demarrer PostgreSQL, executer migrations/seeds, documenter les erreurs reelles, puis corriger les migrations bloquantes.
2. P0 Tenant: durcir `warehouses`, `internal-transfers`, `warehouse-transfers`, `stock-disposal`, `budgets` avec contexte serveur et schemas stricts.
3. P1 API governance: corriger les warnings AJV et raccorder les schemas existants aux routes secondaires.
4. P1 Purchase requests: refactor incremental controller -> routes/service/repository standard, allowlist tri, erreurs standardisees.
5. P1 Security: rate limit auth robuste sans dependance Redis implicite.
6. P1 Sync: brancher migrations sync engine au service, avec device registry, checksum et tests.
7. P2 Frontend: completer workflows CRUD/approbation et ajouter tests E2E permissions/offline.

## Verifications executees

- `npm test`: OK, 16 fichiers de tests, 62 tests passes.
- `npm --prefix frontend run build`: OK, build Vite production genere.

Limite: aucun test PostgreSQL/RLS reel n'a ete lance pendant cet audit, faute de base PostgreSQL explicitement disponible dans le contexte courant.
